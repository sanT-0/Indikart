import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  updateInventoryLevelsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import { indexProducts, removeProducts } from "../../../../../lib/search"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { queueOrderNotification } from "../../../../../lib/business-models"

// Operator actions from the admin products page: publish/unpublish, reject
// with a reason (stored on product metadata for the vendor), and price/stock
// edits. One route because a single save can touch several of these at once.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const productId = req.params.id
  const body = req.body as {
    status?: string
    reason?: string
    price_inr?: number
    price_usd?: number
    stock?: number
  }

  const status = body.status ? String(body.status) : undefined
  if (status && !["published", "draft"].includes(status)) {
    res.status(400).json({ message: "Status must be published or draft." })
    return
  }
  const reason = String(body.reason ?? "").trim().slice(0, 500)
  const hasPrices = body.price_inr !== undefined || body.price_usd !== undefined
  const hasStock = body.stock !== undefined

  const priceInr = body.price_inr === undefined ? undefined : Number(body.price_inr)
  const priceUsd = body.price_usd === undefined ? undefined : Number(body.price_usd)
  if (
    (priceInr !== undefined && (!Number.isFinite(priceInr) || priceInr <= 0)) ||
    (priceUsd !== undefined && (!Number.isFinite(priceUsd) || priceUsd <= 0))
  ) {
    res.status(400).json({ message: "Prices must be greater than zero." })
    return
  }
  const stock = body.stock === undefined ? undefined : Number(body.stock)
  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
    res.status(400).json({ message: "Stock must be a whole number of zero or more." })
    return
  }

  if (!status && !reason && !hasPrices && !hasStock) {
    res.status(400).json({ message: "Nothing to update." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: found } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "metadata",
      "variants.id",
      "variants.prices.amount",
      "variants.prices.currency_code",
    ],
    filters: { id: productId },
  })
  const product = (found as any[])[0]
  if (!product) {
    res.status(404).json({ message: "Product not found." })
    return
  }

  const update: Record<string, any> = { id: product.id }
  if (status) update.status = status
  if (hasPrices) {
    const variant = product.variants?.[0]
    if (!variant) {
      res.status(400).json({ message: "Product has no variant to price." })
      return
    }
    const current = (price: string) =>
      (variant.prices ?? []).find((p: any) => p.currency_code === price)?.amount
    update.variants = [
      {
        id: variant.id,
        prices: [
          {
            currency_code: "inr",
            amount: Math.round((priceInr ?? Number(current("inr") ?? 0) / 100) * 100),
          },
          {
            currency_code: "usd",
            amount: Math.round((priceUsd ?? Number(current("usd") ?? 0) / 100) * 100),
          },
        ],
      },
    ]
  }
  // Reason → vendor-facing note; approval clears any previous note.
  if (reason) update.metadata = { ...(product.metadata ?? {}), moderation_note: reason }
  if (status === "published") {
    update.metadata = { ...(product.metadata ?? {}), moderation_note: null }
  }

  if (Object.keys(update).length > 1) {
    await updateProductsWorkflow(req.scope).run({ input: { products: [update] } })
    // Keep the search index in step with the publish state.
    if (status === "published") await indexProducts(req.scope, [product.id])
    if (status === "draft") await removeProducts([product.id])
  }

  // Vendor approval email (Phase 7 outbox) when a product goes live.
  if (status === "published" && product.status !== "published") {
    try {
      const { data: linked } = await query.graph({
        entity: "product",
        fields: ["id", "vendor.id", "vendor.metadata"],
        filters: { id: product.id },
      })
      const vendor = (linked as any[])[0]?.vendor
      const loginEmail = vendor?.metadata?.login_email
      if (vendor?.id && loginEmail) {
        await queueOrderNotification(req.scope, {
          template: "product.approved",
          recipient_type: "vendor",
          recipient_id: vendor.id,
          recipient_email: loginEmail,
          subject: `"${product.title}" is live on Indikartz`,
          payload: { product_id: product.id, product_title: product.title, vendor_id: vendor.id },
          entity_type: "product",
          entity_id: product.id,
        })
      }
    } catch {
      // Approval emails must never block moderation.
    }
  }

  let newStock: number | undefined
  if (hasStock) {
    const inventory = req.scope.resolve(Modules.INVENTORY) as any
    const [item] = await inventory.listInventoryItems({ sku: product.handle })
    if (item) {
      const { data: locations } = await query.graph({
        entity: "stock_location",
        fields: ["id"],
      })
      const locationId = (locations as any[])[0]?.id
      if (locationId) {
        await updateInventoryLevelsWorkflow(req.scope).run({
          input: {
            updates: [
              {
                inventory_item_id: item.id,
                location_id: locationId,
                stocked_quantity: stock!,
              },
            ],
          },
        })
        newStock = stock
      }
    }
  }

  const { data: updated } = await query.graph({
    entity: "product",
    fields: ["id", "title", "handle", "status", "metadata"],
    filters: { id: product.id },
  })

  await writeAudit(req, actor, {
    action: "product.moderate",
    entity: "product",
    entity_id: product.id,
    details: {
      status: status ?? null,
      reason: reason || null,
      price_inr: priceInr ?? null,
      price_usd: priceUsd ?? null,
      stock: newStock ?? null,
    },
  })

  res.json({ product: (updated as any[])[0], stock: newStock })
}
