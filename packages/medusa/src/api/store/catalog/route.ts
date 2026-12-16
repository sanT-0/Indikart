import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { isProductAvailable, isRuleActive } from "../../../lib/catalog-pricing"

// Storefront-shaped catalog: joins product + linked vendor + compliance + Phase 2 extensions.
// Only public vendor fields leave the backend.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const salesChannelIds = (req as any).publishable_key_context?.sales_channel_ids ?? []

  const rawCountry = String((req.query as any).country ?? "").trim().toUpperCase()
  if (rawCountry && !/^[A-Z]{2}$/.test(rawCountry)) {
    res.status(400).json({ message: "Country must be a 2-letter code." })
    return
  }
  const country = rawCountry || null

  const filters: Record<string, any> = { status: "published" }
  if (salesChannelIds.length) {
    // query.graph filters linked modules through a nested relation, not a flat id.
    filters.sales_channels = { id: salesChannelIds }
  }

  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "title",
      "description",
      "metadata",
      "thumbnail",
      "variants.id",
      "variants.prices.amount",
      "variants.prices.currency_code",
      "vendor.*",
      "product_export_compliance.*",
      "product_domestic_compliance.*",
    ],
    filters,
  })

  const rows = data as any[]
  const ids = rows.map((p) => p.id)
  const catalog = req.scope.resolve("catalog_extension") as any
  const pricing = req.scope.resolve("pricing_extension") as any

  const byProduct = <T extends { product_id: string }>(list: T[]) => {
    const map = new Map<string, T[]>()
    for (const item of list) {
      const bucket = map.get(item.product_id) ?? []
      bucket.push(item)
      map.set(item.product_id, bucket)
    }
    return map
  }

  const [extensions, links, availability, rules] = ids.length
    ? await Promise.all([
        catalog.listProductExtensions({ product_id: { $in: ids } }),
        catalog.listProductCategoryLinks({ product_id: { $in: ids } }),
        catalog.listProductCountryAvailabilities({ product_id: { $in: ids } }),
        pricing.listProductPriceRules({ product_id: { $in: ids }, status: "approved" }),
      ])
    : [[], [], [], []]

  const categoryIds = Array.from(new Set((links as any[]).map((l) => l.category_id)))
  const categories: any[] = categoryIds.length
    ? await catalog.listCategories({ id: { $in: categoryIds }, is_active: true })
    : []
  const categoryById = new Map<string, string>(categories.map((c) => [c.id, c.name]))

  const extMap = new Map<string, any>()
  for (const ext of extensions as any[]) extMap.set(ext.product_id, ext)
  const linkMap = byProduct(links as any[])
  const availMap = byProduct(availability as any[])
  const ruleMap = byProduct((rules as any[]).filter((r) => isRuleActive(r)))

  const products = rows
    .filter((p) => isProductAvailable(availMap.get(p.id) ?? [], country))
    .map((p) => {
      const prices = (p.variants?.[0]?.prices ?? []).map((price: any) => ({
        currency: price.currency_code,
        amount: typeof price.amount === "number" ? price.amount : Number(price.raw_amount?.value ?? 0),
      }))
      const exp = p.product_export_compliance
      const dom = p.product_domestic_compliance
      const ext = extMap.get(p.id)
      const productCategories = (linkMap.get(p.id) ?? [])
        .map((l) => categoryById.get(l.category_id))
        .filter(Boolean)
      const productAvailability = (availMap.get(p.id) ?? []).map((a: any) => ({
        country_code: a.country_code,
        is_available: a.is_available,
        restriction_reason: a.restriction_reason,
        lead_days: a.lead_days,
      }))
      const tier_prices = (ruleMap.get(p.id) ?? [])
        .slice()
        .sort((a: any, b: any) => Number(a.min_qty) - Number(b.min_qty))
        .map((r: any) => ({
          id: r.id,
          kind: r.kind,
          buyer_type: r.buyer_type,
          min_qty: r.min_qty,
          max_qty: r.max_qty,
          unit_price: typeof r.unit_price === "number" ? r.unit_price : Number(r.raw_unit_price?.value ?? r.unit_price),
          currency_code: r.currency_code,
          valid_from: r.valid_from,
          valid_until: r.valid_until,
        }))

      return {
        id: p.id,
        handle: p.handle,
        title: p.title,
        description: p.description,
        thumbnail: p.thumbnail,
        metadata: p.metadata ?? {},
        variant_id: p.variants?.[0]?.id ?? null,
        prices,
        vendor: p.vendor
          ? { id: p.vendor.id, company_name: p.vendor.company_name, origin: p.vendor.shipping_origin }
          : null,
        export_compliance: exp
          ? { is_exportable: exp.is_exportable, hs_code: exp.hs_code, origin_country: exp.origin_country }
          : null,
        domestic_compliance: dom
          ? { is_domestic: dom.is_domestic, hsn_code: dom.hsn_code, gst_rate: dom.gst_rate }
          : null,
        categories: productCategories,
        extension: ext
          ? {
              unit_code: ext.unit_code,
              moq: ext.moq,
              max_qty_per_order: ext.max_qty_per_order,
              weight_grams: ext.weight_grams,
              length_mm: ext.length_mm,
              width_mm: ext.width_mm,
              height_mm: ext.height_mm,
              packaging_type: ext.packaging_type,
              packaging_notes: ext.packaging_notes,
              rfq_only: ext.rfq_only,
              rfq_required_above: ext.rfq_required_above,
              negotiated_pricing_allowed: ext.negotiated_pricing_allowed,
              shelf_life_days: ext.shelf_life_days,
              is_exportable: ext.is_exportable,
            }
          : null,
        availability: productAvailability,
        tier_prices,
      }
    })

  res.json({ products, count: products.length })
}
