import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Active taxonomy for the vendor product form so new categories/units/destinations need no code.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const taxonomy = req.scope.resolve("taxonomy") as any
  const catalog = req.scope.resolve("catalog_extension") as any
  const [countries, units, categories] = await Promise.all([
    taxonomy.listTaxonomyCountries(
      { is_active: true, is_export_destination: true },
      { order: { sort_order: "ASC" } }
    ),
    taxonomy.listUnitOfMeasures({ is_active: true }, { order: { sort_order: "ASC" } }),
    catalog.listCategories({ is_active: true }, { order: { sort_order: "ASC" } }),
  ])
  res.json({
    countries: (countries as any[]).map((c) => ({
      code: c.code,
      name: c.name,
      currency_code: String(c.currency_code).toUpperCase(),
      min_days: c.default_shipping_min_days,
      max_days: c.default_shipping_max_days,
    })),
    units: (units as any[]).map((u) => ({ code: u.code, name: u.name, symbol: u.symbol })),
    categories: (categories as any[]).map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
  })
}
