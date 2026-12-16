import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Public taxonomy for storefront destination labels and unit/moq display.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const taxonomy = req.scope.resolve("taxonomy") as any
  const catalog = req.scope.resolve("catalog_extension") as any
  const [countries, currencies, units, categories] = await Promise.all([
    taxonomy.listTaxonomyCountries(
      { is_active: true },
      { order: { sort_order: "ASC" } }
    ),
    taxonomy.listTaxonomyCurrencies({ is_active: true }, { order: { code: "ASC" } }),
    taxonomy.listUnitOfMeasures({ is_active: true }, { order: { sort_order: "ASC" } }),
    catalog.listCategories({ is_active: true }, { order: { sort_order: "ASC" } }),
  ])
  res.json({
    countries: (countries as any[]).map((c) => ({
      code: c.code,
      name: c.name,
      currency_code: String(c.currency_code).toUpperCase(),
      is_export_destination: c.is_export_destination,
      min_days: c.default_shipping_min_days,
      max_days: c.default_shipping_max_days,
      duty_display_text: c.duty_display_text,
    })),
    currencies: (currencies as any[]).map((c) => ({
      code: c.code,
      name: c.name,
      symbol: c.symbol,
      rate_to_inr:
        typeof c.rate_to_inr === "number" ? c.rate_to_inr : Number(c.raw_rate_to_inr?.value ?? c.rate_to_inr),
    })),
    units: (units as any[]).map((u) => ({ code: u.code, name: u.name, symbol: u.symbol })),
    categories: (categories as any[]).map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
  })
}
