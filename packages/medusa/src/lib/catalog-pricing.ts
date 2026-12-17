// Shared catalogue/pricing validation and rule helpers (Phase 2).
import { cleanText, normalizeCode } from "./account-rules.ts"

export type PriceTierInput = {
  kind: "wholesale" | "tier"
  buyer_type: "all" | "business"
  min_qty: number
  max_qty: number | null
  unit_price: number
  currency_code: string
  valid_from: Date | null
  valid_until: Date | null
}

export type PriceTierResult =
  | { ok: true; value: PriceTierInput }
  | { ok: false; error: string }

const toDate = (value: unknown): Date | null => {
  if (value === undefined || value === null || value === "") return null
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date.")
  return date
}

export function normalizeUnitCode(value: unknown): string {
  const code = String(value ?? "").trim().toLowerCase()
  if (!/^[a-z][a-z0-9_]{1,23}$/.test(code)) {
    throw new RangeError("Unit code must be 2-24 lowercase letters, digits or underscores.")
  }
  return code
}

export function validatePriceTier(input: unknown): PriceTierResult {
  const data = (input ?? {}) as Record<string, unknown>
  const kind = data.kind === "wholesale" ? "wholesale" : data.kind === "tier" || data.kind === undefined ? "tier" : null
  if (!kind) return { ok: false, error: "Rule kind must be tier or wholesale." }
  const buyerType = data.buyer_type === "business" ? "business" : data.buyer_type === "all" || data.buyer_type === undefined ? "all" : null
  if (!buyerType) return { ok: false, error: "Buyer type must be all or business." }

  const minQty = Number(data.min_qty)
  if (!Number.isInteger(minQty) || minQty < 1) {
    return { ok: false, error: "Minimum quantity must be a whole number of at least 1." }
  }
  const rawMax = data.max_qty
  const maxQty = rawMax === undefined || rawMax === null || rawMax === "" ? null : Number(rawMax)
  if (maxQty !== null && (!Number.isInteger(maxQty) || maxQty < minQty)) {
    return { ok: false, error: "Maximum quantity must be empty or at least the minimum quantity." }
  }
  const unitPrice = Number(data.unit_price)
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    return { ok: false, error: "Unit price must be greater than zero." }
  }
  let currency: string | null
  try {
    currency = normalizeCode(data.currency_code ?? "inr", 3)
  } catch {
    return { ok: false, error: "Currency must be a 3-letter code." }
  }
  if (!currency) return { ok: false, error: "Currency is required." }

  let validFrom: Date | null
  let validUntil: Date | null
  try {
    validFrom = toDate(data.valid_from)
    validUntil = toDate(data.valid_until)
  } catch {
    return { ok: false, error: "Validity dates must be valid dates." }
  }
  if (validFrom && validUntil && validUntil <= validFrom) {
    return { ok: false, error: "Valid until must be after valid from." }
  }

  return {
    ok: true,
    value: {
      kind,
      buyer_type: buyerType,
      min_qty: minQty,
      max_qty: maxQty,
      unit_price: unitPrice,
      currency_code: currency.toLowerCase(),
      valid_from: validFrom,
      valid_until: validUntil,
    },
  }
}

export function isRuleActive(
  rule: { status?: string | null; valid_from?: Date | string | null; valid_until?: Date | string | null },
  now: Date = new Date()
): boolean {
  if (rule.status !== "approved") return false
  if (rule.valid_from && new Date(rule.valid_from) > now) return false
  if (rule.valid_until && new Date(rule.valid_until) < now) return false
  return true
}

/** A product is available unless a country row marks it unavailable or unverified. */
export function isProductAvailable(
  availability: {
    country_code: string
    is_available: boolean
    verification_status?: string | null
  }[],
  countryCode: string | null | undefined
): boolean {
  if (!countryCode) return true
  const code = countryCode.toUpperCase()
  const row = availability.find((item) => item.country_code.toUpperCase() === code)
  if (!row) return true
  if (row.verification_status && row.verification_status !== "verified") return false
  return row.is_available !== false
}

export function normalizeSlug(value: unknown): string {
  const text = cleanText(value, 100) ?? ""
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80)
}
