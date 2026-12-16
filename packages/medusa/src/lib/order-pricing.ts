// Pure order pricing/destination/duty helpers (Phase 3). All money in integer minor units (paise).

export type ResolvableRule = {
  id: string
  kind: "wholesale" | "tier"
  buyer_type: "all" | "business"
  min_qty: number
  max_qty: number | null
  unit_price: number
  currency_code: string
  status: string
  valid_from?: Date | string | null
  valid_until?: Date | string | null
  variant_id?: string | null
}

export type PickedPrice = {
  unit_price: number
  price_source: "tier" | "wholesale" | "retail"
  price_rule_id: string | null
  retail_price: number
}

export type LineAction = "checkout" | "rfq" | "blocked"

export type LineValidation = {
  action: LineAction
  code: string | null
  reason: string | null
}

export type FeeRule = {
  is_allowed?: boolean | null
  shipping_fee: number
  handling_fee: number
  duty_pct: number
  tax_pct: number
  blocked_reason?: string | null
}

export type Breakdown = {
  product_total: number
  shipping_total: number
  handling_total: number
  tax_total: number
  duty_estimate: number
  grand_total: number
}

const toNumber = (value: unknown): number => {
  if (typeof value === "number") return value
  if (value && typeof value === "object" && "value" in (value as any)) return Number((value as any).value)
  return Number(value ?? 0)
}

/** Rule unit_price may be stored in a foreign currency; convert to INR minor units. */
export function toInrMinor(
  amount: number,
  currencyCode: string,
  rates: Record<string, number> = {}
): number | null {
  const code = String(currencyCode || "inr").toLowerCase()
  const value = toNumber(amount)
  if (code === "inr") return Math.round(value)
  const rate = rates[code]
  if (!rate || !Number.isFinite(rate) || rate <= 0) return null
  return Math.round(value * rate)
}

export function isRuleActiveOn(rule: ResolvableRule, now: Date): boolean {
  if (rule.status !== "approved") return false
  if (rule.valid_from && new Date(rule.valid_from) > now) return false
  if (rule.valid_until && new Date(rule.valid_until) < now) return false
  return true
}

/** Price priority: tier > wholesale > retail; within a kind, highest matching min_qty wins. */
export function resolvePrice(input: {
  retailPriceInr: number
  quantity: number
  buyerType: "individual" | "business"
  rules: ResolvableRule[]
  variantId?: string | null
  rates?: Record<string, number>
  now?: Date
}): PickedPrice {
  const now = input.now ?? new Date()
  const retail = Math.round(toNumber(input.retailPriceInr))
  const rates = input.rates ?? {}
  const eligible = input.rules.filter((rule) => {
    if (!isRuleActiveOn(rule, now)) return false
    if (rule.buyer_type === "business" && input.buyerType !== "business") return false
    if (rule.variant_id && rule.variant_id !== input.variantId) return false
    const qty = input.quantity
    if (qty < Number(rule.min_qty)) return false
    if (rule.max_qty != null && qty > Number(rule.max_qty)) return false
    return true
  })

  for (const kind of ["tier", "wholesale"] as const) {
    const matched = eligible
      .filter((rule) => rule.kind === kind)
      .sort(
        (a, b) =>
          Number(b.min_qty) - Number(a.min_qty) ||
          Number(b.buyer_type === "business") - Number(a.buyer_type === "business")
      )
    for (const rule of matched) {
      const inr = toInrMinor(rule.unit_price, rule.currency_code, rates)
      if (inr == null || inr <= 0) continue
      return { unit_price: inr, price_source: kind, price_rule_id: rule.id, retail_price: retail }
    }
  }
  return { unit_price: retail, price_source: "retail", price_rule_id: null, retail_price: retail }
}

export function validateOrderLine(input: {
  quantity: number
  moq?: number | null
  maxQty?: number | null
  rfqOnly?: boolean | null
  rfqRequiredAbove?: number | null
  available?: boolean | null
  restrictionReason?: string | null
  stockAvailable?: number | null
}): LineValidation {
  const qty = Number(input.quantity)
  if (!Number.isFinite(qty) || qty < 1) {
    return { action: "blocked", code: "quantity", reason: "Quantity must be at least 1." }
  }
  if (input.available === false) {
    return {
      action: "blocked",
      code: "destination_unavailable",
      reason: input.restrictionReason || "This product is not available for delivery to this destination.",
    }
  }
  if (input.rfqOnly) {
    return {
      action: "rfq",
      code: "rfq_only",
      reason: "This product is available by quotation only. Request a quote instead of direct checkout.",
    }
  }
  if (input.rfqRequiredAbove != null && qty > Number(input.rfqRequiredAbove)) {
    return {
      action: "rfq",
      code: "rfq_quantity",
      reason: `Orders above ${input.rfqRequiredAbove} units need a quotation.`,
    }
  }
  const moq = Number(input.moq ?? 1)
  if (moq > 1 && qty < moq) {
    return {
      action: "blocked",
      code: "moq",
      reason: `Minimum order quantity is ${moq} units.`,
    }
  }
  if (input.maxQty != null && qty > Number(input.maxQty)) {
    return {
      action: "blocked",
      code: "max_qty",
      reason: `Maximum ${input.maxQty} units per order.`,
    }
  }
  if (input.stockAvailable != null && qty > Number(input.stockAvailable)) {
    return {
      action: "blocked",
      code: "stock",
      reason: `Only ${Math.max(0, Number(input.stockAvailable))} units are in stock.`,
    }
  }
  return { action: "checkout", code: null, reason: null }
}

/** Shipping option price in INR minor units = shipping + handling + duty + tax. */
export function landedFeesInr(productTotalInr: number, rule: FeeRule): Breakdown {
  const product = Math.max(0, Math.round(toNumber(productTotalInr)))
  const shipping = Math.max(0, Math.round(toNumber(rule.shipping_fee)))
  const handling = Math.max(0, Math.round(toNumber(rule.handling_fee)))
  const duty = Math.round((product * toNumber(rule.duty_pct)) / 100)
  const tax = Math.round((product * toNumber(rule.tax_pct)) / 100)
  return {
    product_total: product,
    shipping_total: shipping,
    handling_total: handling,
    tax_total: tax,
    duty_estimate: duty,
    grand_total: product + shipping + handling + tax + duty,
  }
}

/** Convert INR minor units into the display currency minor units at `rateToInr` (INR per 1 unit foreign). */
export function convertFromInr(amountInr: number, rateToInr: number): number {
  const value = toNumber(amountInr)
  const rate = Number(rateToInr)
  if (!Number.isFinite(rate) || rate <= 0) return Math.round(value)
  return Math.round(value / rate)
}

export function convertBreakdown(
  breakdown: Breakdown,
  rateToInr: number
): Breakdown {
  return {
    product_total: convertFromInr(breakdown.product_total, rateToInr),
    shipping_total: convertFromInr(breakdown.shipping_total, rateToInr),
    handling_total: convertFromInr(breakdown.handling_total, rateToInr),
    tax_total: convertFromInr(breakdown.tax_total, rateToInr),
    duty_estimate: convertFromInr(breakdown.duty_estimate, rateToInr),
    grand_total: convertFromInr(breakdown.grand_total, rateToInr),
  }
}
