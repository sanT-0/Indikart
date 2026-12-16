import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../lib/admin"
import { cleanText, normalizeCode } from "../../../lib/account-rules"
import { normalizeSlug, normalizeUnitCode } from "../../../lib/catalog-pricing"

const bool = (value: unknown, fallback = true) => {
  if (value === undefined || value === null || value === "") return fallback
  return value === true || value === "true" || value === "on" || value === "1"
}
const intOrNull = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) throw new RangeError("Must be a whole number of zero or more.")
  return n
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "finance", "support"])
  if (!actor) return
  const taxonomy = req.scope.resolve("taxonomy") as any
  const catalog = req.scope.resolve("catalog_extension") as any
  const [countries, currencies, units, categories] = await Promise.all([
    taxonomy.listTaxonomyCountries({}, { order: { sort_order: "ASC" } }),
    taxonomy.listTaxonomyCurrencies({}, { order: { code: "ASC" } }),
    taxonomy.listUnitOfMeasures({}, { order: { sort_order: "ASC" } }),
    catalog.listCategories({}, { order: { sort_order: "ASC" } }),
  ])
  res.json({
    countries: countries.map((c: any) => ({ ...c, currency_code: String(c.currency_code).toUpperCase() })),
    currencies,
    units,
    categories,
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const body = (req.body ?? {}) as { entity?: string; action?: string; data?: Record<string, any> }
  const entity = String(body.entity ?? "")
  const action = String(body.action ?? "upsert")
  const data = body.data ?? {}
  const taxonomy = req.scope.resolve("taxonomy") as any
  const catalog = req.scope.resolve("catalog_extension") as any

  try {
    if (entity === "country") {
      const code = normalizeCode(data.code, 2)
      if (!code) throw new RangeError("Country code is required.")
      const existing = action === "delete" ? null : (await taxonomy.listTaxonomyCountries({ code }))[0]
      if (action === "delete") {
        await taxonomy.deleteTaxonomyCountries(code)
        await writeAudit(req, actor, { action: "catalogue.country.delete", entity: "taxonomy_country", entity_id: code })
        res.json({ ok: true })
        return
      }
      const currency = normalizeCode(data.currency_code, 3)
      if (!currency) throw new RangeError("Currency code is required.")
      const name = cleanText(data.name, 80)
      if (!name) throw new RangeError("Country name is required.")
      const payload = {
        code,
        name,
        currency_code: currency,
        dial_code: cleanText(data.dial_code, 10),
        is_active: bool(data.is_active, existing?.is_active ?? true),
        is_export_destination: bool(data.is_export_destination, existing?.is_export_destination ?? true),
        default_shipping_min_days: intOrNull(data.default_shipping_min_days ?? existing?.default_shipping_min_days),
        default_shipping_max_days: intOrNull(data.default_shipping_max_days ?? existing?.default_shipping_max_days),
        duty_display_text: cleanText(data.duty_display_text, 160),
        sort_order: intOrNull(data.sort_order ?? existing?.sort_order ?? 0) ?? 0,
        updated_by: actor.email,
      }
      const saved = existing
        ? await taxonomy.updateTaxonomyCountries(payload)
        : await taxonomy.createTaxonomyCountries(payload)
      await writeAudit(req, actor, {
        action: `catalogue.country.${existing ? "update" : "create"}`,
        entity: "taxonomy_country",
        entity_id: code,
        details: { before: existing ?? null, after: payload },
      })
      res.json({ ok: true, item: saved })
      return
    }

    if (entity === "currency") {
      const code = normalizeCode(data.code, 3)
      if (!code) throw new RangeError("Currency code is required.")
      const existing = action === "delete" ? null : (await taxonomy.listTaxonomyCurrencies({ code }))[0]
      if (action === "delete") {
        await taxonomy.deleteTaxonomyCurrencies(code)
        await writeAudit(req, actor, { action: "catalogue.currency.delete", entity: "taxonomy_currency", entity_id: code })
        res.json({ ok: true })
        return
      }
      const name = cleanText(data.name, 80)
      const symbol = cleanText(data.symbol, 8)
      if (!name || !symbol) throw new RangeError("Currency name and symbol are required.")
      const rate = Number(data.rate_to_inr ?? existing?.rate_to_inr ?? 1)
      if (!Number.isFinite(rate) || rate <= 0) throw new RangeError("Rate to INR must be greater than zero.")
      const payload = {
        code,
        name,
        symbol,
        rate_to_inr: rate,
        raw_rate_to_inr: { value: String(rate), precision: 20 },
        rate_source: cleanText(data.rate_source, 40) ?? "manual",
        rate_updated_at: new Date(),
        is_active: bool(data.is_active, existing?.is_active ?? true),
      }
      const saved = existing
        ? await taxonomy.updateTaxonomyCurrencies(payload)
        : await taxonomy.createTaxonomyCurrencies(payload)
      await writeAudit(req, actor, {
        action: `catalogue.currency.${existing ? "update" : "create"}`,
        entity: "taxonomy_currency",
        entity_id: code,
        details: {
          before: existing ? { ...existing, rate_to_inr: Number(existing.rate_to_inr) } : null,
          after: payload,
        },
      })
      res.json({ ok: true, item: saved })
      return
    }

    if (entity === "unit") {
      const code = normalizeUnitCode(data.code)
      const existing = action === "delete" ? null : (await taxonomy.listUnitOfMeasures({ code }))[0]
      if (action === "delete") {
        await taxonomy.deleteUnitOfMeasures(code)
        await writeAudit(req, actor, { action: "catalogue.unit.delete", entity: "unit_of_measure", entity_id: code })
        res.json({ ok: true })
        return
      }
      const name = cleanText(data.name, 80)
      if (!name) throw new RangeError("Unit name is required.")
      const payload = {
        code,
        name,
        symbol: cleanText(data.symbol, 12),
        is_active: bool(data.is_active, existing?.is_active ?? true),
        sort_order: intOrNull(data.sort_order ?? existing?.sort_order ?? 0) ?? 0,
      }
      const saved = existing
        ? await taxonomy.updateUnitOfMeasures(payload)
        : await taxonomy.createUnitOfMeasures(payload)
      await writeAudit(req, actor, {
        action: `catalogue.unit.${existing ? "update" : "create"}`,
        entity: "unit_of_measure",
        entity_id: code,
        details: { before: existing ?? null, after: payload },
      })
      res.json({ ok: true, item: saved })
      return
    }

    if (entity === "category") {
      const id = cleanText(data.id, 64)
      const existing = id ? await catalog.retrieveCategory(id) : null
      if (action === "delete") {
        if (!id || !existing) throw new RangeError("Category not found.")
        await catalog.deleteCategories(id)
        await writeAudit(req, actor, { action: "catalogue.category.delete", entity: "category", entity_id: id, details: { before: existing } })
        res.json({ ok: true })
        return
      }
      const name = cleanText(data.name, 100)
      if (!name) throw new RangeError("Category name is required.")
      const slug = normalizeSlug(data.slug || name)
      if (!slug) throw new RangeError("Category slug is invalid.")
      const payload = {
        name,
        slug,
        parent_id: cleanText(data.parent_id, 64),
        description: cleanText(data.description, 500),
        image_url: cleanText(data.image_url, 500),
        sort_order: intOrNull(data.sort_order ?? existing?.sort_order ?? 0) ?? 0,
        is_active: bool(data.is_active, existing?.is_active ?? true),
      }
      const saved = existing
        ? await catalog.updateCategories({ id: existing.id, ...payload })
        : await catalog.createCategories(payload)
      await writeAudit(req, actor, {
        action: `catalogue.category.${existing ? "update" : "create"}`,
        entity: "category",
        entity_id: saved.id,
        details: { before: existing ?? null, after: payload },
      })
      res.json({ ok: true, item: saved })
      return
    }

    res.status(400).json({ message: "Unknown catalogue entity." })
  } catch (error: any) {
    const message = error?.message ?? "Could not save."
    res.status(message.includes("duplicate") || message.includes("unique") ? 409 : 400).json({
      message: message.includes("duplicate") || message.includes("unique") ? "That slug or code already exists." : message,
    })
  }
}
