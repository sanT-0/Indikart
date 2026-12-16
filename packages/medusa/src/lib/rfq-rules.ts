// Pure RFQ/quotation rules (Phase 4). Money in integer INR minor units (paise).

export const RFQ_OPEN_STATUSES = ["submitted", "in_review", "quoted", "negotiating"] as const
export const RFQ_OVERRIDE_STATUSES = [
  "submitted",
  "in_review",
  "quoted",
  "negotiating",
  "rejected",
  "expired",
  "cancelled",
] as const

export function formatRfqNumber(sequence: number, year: number): string {
  const seq = Math.max(1, Math.floor(Number(sequence) || 1))
  return `RFQ-${year}-${String(seq).padStart(4, "0")}`
}

export function parseRfqSequence(existingNumbers: string[], year: number): number {
  const prefix = `RFQ-${year}-`
  let max = 0
  for (const value of existingNumbers) {
    if (typeof value !== "string" || !value.startsWith(prefix)) continue
    const parsed = Number(value.slice(prefix.length))
    if (Number.isFinite(parsed) && parsed > max) max = parsed
  }
  return max + 1
}

export function isQuoteExpired(validUntil: string | Date, now: Date = new Date()): boolean {
  const end = new Date(validUntil).getTime()
  if (!Number.isFinite(end)) return true
  return end < now.getTime()
}

export function canAcceptQuote(
  quote: { status: string; valid_until: string | Date },
  now: Date = new Date()
): { ok: boolean; reason: string | null } {
  if (quote.status !== "submitted") {
    return { ok: false, reason: "This quotation is no longer active." }
  }
  if (isQuoteExpired(quote.valid_until, now)) {
    return { ok: false, reason: "This quotation has expired." }
  }
  return { ok: true, reason: null }
}

export type QuotationMoneyInput = {
  items: { quantity: number; unit_price: number; title?: string }[]
  shipping_inr?: number
  handling_inr?: number
  duty_inr?: number
  tax_inr?: number
}

export type QuotationTotals = {
  subtotal_inr: number
  shipping_inr: number
  handling_inr: number
  duty_inr: number
  tax_inr: number
  total_inr: number
  items: { quantity: number; unit_price: number; line_total: number; title?: string }[]
}

const toInt = (value: unknown): number => {
  const n = Number(value)
  if (!Number.isFinite(n)) return NaN
  return Math.round(n)
}

/** Validates and totals a quotation. Returns an error message when input is invalid. */
export function validateQuotationInput(
  input: QuotationMoneyInput & {
    valid_until?: string | Date | null
    delivery_min_days?: number | null
    delivery_max_days?: number | null
  },
  now: Date = new Date()
): { ok: true; totals: QuotationTotals } | { ok: false; error: string } {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: "Quotation needs at least one item." }
  }
  const items: QuotationTotals["items"] = []
  for (const item of input.items) {
    const quantity = Number(item.quantity)
    if (!Number.isInteger(quantity) || quantity < 1) {
      return { ok: false, error: "Quotation item quantity must be a positive whole number." }
    }
    const unitPrice = toInt(item.unit_price)
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { ok: false, error: `Unit price for ${item.title ?? "item"} must be greater than zero.` }
    }
    items.push({
      title: item.title,
      quantity,
      unit_price: unitPrice,
      line_total: quantity * unitPrice,
    })
  }
  const fees = {
    shipping_inr: toInt(input.shipping_inr ?? 0),
    handling_inr: toInt(input.handling_inr ?? 0),
    duty_inr: toInt(input.duty_inr ?? 0),
    tax_inr: toInt(input.tax_inr ?? 0),
  }
  for (const [key, value] of Object.entries(fees)) {
    if (!Number.isFinite(value) || value < 0) {
      return { ok: false, error: `${key.replace("_inr", "")} must be zero or greater.` }
    }
  }
  if (!input.valid_until) {
    return { ok: false, error: "Quotation validity date is required." }
  }
  const validUntil = new Date(input.valid_until)
  if (Number.isNaN(validUntil.getTime())) {
    return { ok: false, error: "Quotation validity date is invalid." }
  }
  if (validUntil.getTime() <= now.getTime()) {
    return { ok: false, error: "Quotation validity must be a future date." }
  }
  const minDays = input.delivery_min_days
  const maxDays = input.delivery_max_days
  if (minDays != null && (!Number.isFinite(Number(minDays)) || Number(minDays) < 0)) {
    return { ok: false, error: "Minimum delivery days must be zero or greater." }
  }
  if (maxDays != null && (!Number.isFinite(Number(maxDays)) || Number(maxDays) < 0)) {
    return { ok: false, error: "Maximum delivery days must be zero or greater." }
  }
  if (minDays != null && maxDays != null && Number(minDays) > Number(maxDays)) {
    return { ok: false, error: "Minimum delivery days cannot exceed maximum delivery days." }
  }
  const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
  const totals: QuotationTotals = {
    subtotal_inr: subtotal,
    ...fees,
    total_inr:
      subtotal + fees.shipping_inr + fees.handling_inr + fees.duty_inr + fees.tax_inr,
    items,
  }
  return { ok: true, totals }
}

/** RFQ status after a quotation version is submitted. */
export function rfqStatusForQuote(version: number): "quoted" | "negotiating" {
  return version > 1 ? "negotiating" : "quoted"
}

export function isValidOverrideStatus(status: string): boolean {
  return (RFQ_OVERRIDE_STATUSES as readonly string[]).includes(status)
}

export function canTransitionOverride(current: string, next: string): boolean {
  if (!isValidOverrideStatus(next)) return false
  if (current === "converted") return false
  if (next === current) return false
  return true
}
