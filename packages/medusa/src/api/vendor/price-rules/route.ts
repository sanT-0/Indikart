import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { validatePriceTier } from "../../../lib/catalog-pricing"

const raw = (n: number) => ({ value: String(Math.round(n)), precision: 20 })

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const pricing = req.scope.resolve("pricing_extension") as any
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "variants.prices.amount",
      "variants.prices.currency_code",
    ],
    filters: { vendor: { id: vendorId } },
  })
  const productIds = (products as any[]).map((p) => p.id)
  const rules = productIds.length
    ? await pricing.listProductPriceRules(
        { vendor_id: vendorId, product_id: { $in: productIds } },
        { order: { created_at: "DESC" } }
      )
    : []
  const productMap = new Map<string, any>((products as any[]).map((p) => [p.id, p]))
  const [vendorPolicy] = await pricing.listVendorPricingPolicies({ vendor_id: vendorId })
  res.json({
    rules: (rules as any[]).map((r) => ({
      ...r,
      unit_price:
        typeof r.unit_price === "number" ? r.unit_price : Number(r.raw_unit_price?.value ?? r.unit_price),
      product_title: productMap.get(r.product_id)?.title ?? null,
    })),
    products: (products as any[]).map((p) => ({
      id: p.id,
      title: p.title,
      handle: p.handle,
      prices: (p.variants?.[0]?.prices ?? []).map((price: any) => ({
        currency: price.currency_code,
        amount:
          typeof price.amount === "number" ? price.amount : Number(price.raw_amount?.value ?? 0),
      })),
    })),
    vendor_policy: vendorPolicy ?? null,
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const body = (req.body ?? {}) as Record<string, any>
  const productId = String(body.product_id ?? "").trim()
  if (!productId) {
    res.status(400).json({ message: "Product is required." })
    return
  }
  const parsed = validatePriceTier(body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const pricing = req.scope.resolve("pricing_extension") as any
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "title", "variants.id", "variants.prices.amount", "variants.prices.currency_code"],
    filters: { id: productId, vendor: { id: vendorId } },
  })
  const product = (products as any[])[0]
  if (!product) {
    res.status(404).json({ message: "Product not found in your catalog." })
    return
  }
  const [globalPolicy] = await pricing.listPricingPolicies({ key: "tiers_enabled" })
  if (globalPolicy && globalPolicy.value === false) {
    res.status(400).json({ message: "Tier pricing is disabled." })
    return
  }
  const [vendorPolicy] = await pricing.listVendorPricingPolicies({ vendor_id: vendorId })
  if (vendorPolicy && vendorPolicy.can_offer_tiers === false) {
    res.status(400).json({ message: "Your account cannot offer tier pricing." })
    return
  }
  const existingRules = await pricing.listProductPriceRules({ product_id: productId })
  const limit = vendorPolicy?.tier_max_count ?? 20
  if ((existingRules as any[]).length >= Number(limit)) {
    res.status(400).json({ message: `At most ${limit} tiers are allowed on a product.` })
    return
  }
  const prices = (product.variants?.[0]?.prices ?? []).map((price: any) => ({
    currency: price.currency_code,
    amount: typeof price.amount === "number" ? price.amount : Number(price.raw_amount?.value ?? 0),
  }))
  if (!prices.some((price: any) => price.currency === parsed.value.currency_code)) {
    res.status(400).json({ message: `Product has no base price in ${parsed.value.currency_code.toUpperCase()}.` })
    return
  }
  const rule = await pricing.createProductPriceRules({
    product_id: productId,
    variant_id: product.variants?.[0]?.id ?? null,
    vendor_id: vendorId,
    ...parsed.value,
    unit_price: parsed.value.unit_price,
    raw_unit_price: raw(parsed.value.unit_price),
    status: "pending",
    created_by: vendorId,
  })
  res.status(201).json({
    rule: {
      ...rule,
      unit_price:
        typeof rule.unit_price === "number" ? rule.unit_price : Number(rule.raw_unit_price?.value ?? 0),
      product_title: product.title,
    },
  })
}
