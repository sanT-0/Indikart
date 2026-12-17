import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../lib/admin"
import { cleanText } from "../../../lib/account-rules"

const bool = (value: unknown, fallback = true) => {
  if (value === undefined || value === null || value === "") return fallback
  return value === true || value === "true" || value === "on" || value === "1"
}
const money = (value: unknown, fallback: number): number => {
  if (value === undefined || value === null || value === "") return fallback
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) throw new RangeError("Fees must be whole paise of zero or more.")
  return n
}
const pct = (value: unknown, fallback: number): number => {
  if (value === undefined || value === null || value === "") return fallback
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new RangeError("Percentages must be between 0 and 100.")
  return n
}
const days = (value: unknown, fallback: number | null): number | null => {
  if (value === undefined) return fallback
  if (value === null || value === "") return null
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) throw new RangeError("Days must be a whole number of zero or more.")
  return n
}

// Manual per-country shipping/handling/duty/tax rules (Phase 3, override later via provider adapters).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "finance", "support"])
  if (!actor) return
  const shipping = req.scope.resolve("shipping") as any
  const taxonomy = req.scope.resolve("taxonomy") as any
  const [rules, countries] = await Promise.all([
    shipping.listCountryShippingRules({}),
    taxonomy.listTaxonomyCountries({}, { order: { sort_order: "ASC" } }),
  ])
  res.json({
    rules: (rules as any[]).map((r) => ({ ...r, country_code: String(r.country_code).toUpperCase() })),
    countries: (countries as any[]).map((c) => ({
      code: c.code,
      name: c.name,
      is_active: c.is_active,
      is_export_destination: c.is_export_destination,
      currency_code: String(c.currency_code).toUpperCase(),
    })),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const body = (req.body ?? {}) as Record<string, any>
  const data = (body.data ?? body) as Record<string, any>
  const countryCode = String(data.country_code ?? "").trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    res.status(400).json({ message: "Country must be a 2-letter code." })
    return
  }
  const shipping = req.scope.resolve("shipping") as any
  try {
    const [existing] = await shipping.listCountryShippingRules({ country_code: countryCode })
    const payload = {
      country_code: countryCode,
      business_model: null,
      is_allowed: bool(data.is_allowed, existing?.is_allowed ?? true),
      shipping_fee: money(data.shipping_fee, existing?.shipping_fee ?? 0),
      handling_fee: money(data.handling_fee, existing?.handling_fee ?? 0),
      duty_pct: pct(data.duty_pct, existing?.duty_pct ?? 0),
      tax_pct: pct(data.tax_pct, existing?.tax_pct ?? 0),
      min_days: days(data.min_days, existing?.min_days ?? null),
      max_days: days(data.max_days, existing?.max_days ?? null),
      blocked_reason: cleanText(data.blocked_reason, 200),
      updated_by: actor.email,
    }
    if (payload.min_days != null && payload.max_days != null && payload.max_days < payload.min_days) {
      throw new RangeError("Max days must be at least min days.")
    }
    const saved = existing
      ? await shipping.updateCountryShippingRules({ id: existing.id, ...payload })
      : await shipping.createCountryShippingRules(payload)
    await writeAudit(req, actor, {
      action: `shipping_rule.${existing ? "update" : "create"}`,
      entity: "country_shipping_rule",
      entity_id: saved.id,
      details: { before: existing ?? null, after: payload },
    })
    res.json({ ok: true, rule: saved })
  } catch (error: any) {
    if (error instanceof RangeError) {
      res.status(400).json({ message: error.message })
      return
    }
    throw error
  }
}
