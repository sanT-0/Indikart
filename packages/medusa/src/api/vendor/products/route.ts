import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createInventoryItemsWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows"

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80)

// Vendor product creator. Creates a publishable product in the vendor's own
// catalog plus the export/domestic compliance rows the storefront reads.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const body = req.body as {
    title?: string
    description?: string
    story?: string
    category?: string
    origin?: string
    hs_code?: string
    gst_rate?: number
    price_inr?: number
    price_usd?: number
    stock?: number
    thumbnail?: string
  }

  const title = String(body.title ?? "").trim()
  const description = String(body.description ?? "").trim()
  const story = String(body.story ?? "").trim()
  const category = String(body.category ?? "").trim()
  const origin = String(body.origin ?? "").trim()
  const hsCode = String(body.hs_code ?? "").trim()
  const gstRate = Number(body.gst_rate)
  const priceInr = Number(body.price_inr)
  const priceUsd = Number(body.price_usd)
  const stock = Number(body.stock ?? 0)
  const thumbnail = String(body.thumbnail ?? "").trim()

  if (title.length < 3 || title.length > 120) {
    res.status(400).json({ message: "Title must be 3-120 characters." })
    return
  }
  if (description.length < 10 || description.length > 2000) {
    res.status(400).json({ message: "Description must be 10-2000 characters." })
    return
  }
  if (!category || !origin) {
    res.status(400).json({ message: "Category and origin are required." })
    return
  }
  if (!/^\d{6,8}$/.test(hsCode)) {
    res.status(400).json({ message: "HS code must be 6-8 digits." })
    return
  }
  if (![0, 5, 12, 18, 28].includes(gstRate)) {
    res.status(400).json({ message: "GST rate must be 0, 5, 12, 18 or 28." })
    return
  }
  if (!Number.isFinite(priceInr) || priceInr <= 0 || !Number.isFinite(priceUsd) || priceUsd <= 0) {
    res.status(400).json({ message: "Both INR and USD prices must be greater than zero." })
    return
  }
  if (!Number.isInteger(stock) || stock < 0) {
    res.status(400).json({ message: "Stock must be a whole number of zero or more." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any
  const vendor = await vendorService.retrieveVendor(vendorId)
  if (vendor.kyc_status !== "verified") {
    res.status(403).json({ message: "KYC must be verified before adding products." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const link = req.scope.resolve(ContainerRegistrationKeys.LINK)
  const fulfillment = req.scope.resolve(Modules.FULFILLMENT) as any
  const extensionService = req.scope.resolve("product_extension") as any
  const complianceService = req.scope.resolve("export_compliance") as any

  const [profile] = await fulfillment.listShippingProfiles({ type: "default" })
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id"],
  })
  const salesChannelId = (channels as any[])[0]?.id

  let handle = slugify(title) || `product-${Date.now().toString(36)}`
  const { data: taken } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { handle },
  })
  if ((taken as any[]).length) handle = `${handle}-${Date.now().toString(36)}`

  // Stock is tracked in the warehouse stock location the seed creates.
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id"],
  })
  const locationId = (locations as any[])[0]?.id
  let inventoryItemId: string | undefined
  if (locationId) {
    const { result: items } = await createInventoryItemsWorkflow(req.scope).run({
      input: {
        items: [
          {
            sku: handle,
            title,
            location_levels: [{ location_id: locationId, stocked_quantity: stock }],
          },
        ],
      },
    })
    inventoryItemId = items[0].id
  }

  const { result } = await createProductsWorkflow(req.scope).run({
    input: {
      products: [
        {
          title,
          handle,
          description,
          status: "draft",
          thumbnail: thumbnail || undefined,
          metadata: { category, story, origin, created_by_vendor: vendorId },
          shipping_profile_id: profile.id,
          sales_channels: salesChannelId ? [{ id: salesChannelId }] : [],
          options: [{ title: "Size", values: ["One size"] }],
          variants: [
            {
              title: "One size",
              sku: handle,
              manage_inventory: Boolean(inventoryItemId),
              inventory_items: inventoryItemId
                ? [{ inventory_item_id: inventoryItemId, required_quantity: 1 }]
                : undefined,
              options: { Size: "One size" },
              prices: [
                { amount: Math.round(priceInr * 100), currency_code: "inr" },
                { amount: Math.round(priceUsd * 100), currency_code: "usd" },
              ],
            },
          ],
        },
      ],
    },
  })
  const productId = result[0].id

  const safeLink = async (payload: any) => {
    try {
      await link.create(payload)
    } catch (e: any) {
      // The link may already exist; surface anything else so it isn't lost.
      console.error("[vendor/products] link failed:", e.message)
    }
  }
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    vendor: { vendor_id: vendorId },
  })
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    [Modules.FULFILLMENT]: { shipping_profile_id: profile.id },
  })

  const exp = await extensionService.createProductExportCompliances({
    product_id: productId,
    is_exportable: true,
    hs_code: hsCode,
    origin_country: "IN",
    export_price_adjustment: 0,
  })
  const dom = await extensionService.createProductDomesticCompliances({
    product_id: productId,
    is_domestic: true,
    hsn_code: hsCode,
    gst_rate: gstRate,
  })
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    product_extension: { product_export_compliance_id: exp.id },
  })
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    product_extension: { product_domestic_compliance_id: dom.id },
  })

  const [existingHs] = await complianceService.listHSCodes({ code: hsCode })
  if (!existingHs) {
    await complianceService.createHSCodes({
      code: hsCode,
      description: title,
      level: hsCode.length,
      gst_rate: gstRate,
      export_policy: "free",
    })
  }

  res.status(201).json({ product: { id: productId, title, handle } })
}
