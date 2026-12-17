// Server-side cart/checkout pricing resolution, destination validation and landed estimate (Phase 3).
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { isProductAvailable } from "./catalog-pricing.ts"
import {
  convertBreakdown,
  convertFromInr,
  landedFeesInr,
  resolvePrice,
  validateOrderLine,
  type Breakdown,
  type FeeRule,
  type LineAction,
} from "./order-pricing.ts"

export type EstimateItemInput = {
  product_id: string
  variant_id?: string | null
  quantity: number
}

export type ResolvedLine = {
  product_id: string
  variant_id: string | null
  handle: string | null
  title: string
  quantity: number
  unit_code: string
  unit_label: string | null
  moq: number
  max_qty_per_order: number | null
  rfq_only: boolean
  rfq_required_above: number | null
  retail_price: number
  unit_price: number
  price_source: "tier" | "wholesale" | "retail"
  price_rule_id: string | null
  line_total: number
  display_unit_price: number
  display_line_total: number
  action: LineAction
  code: string | null
  reason: string | null
  hs_code: string | null
  gst_rate: number | null
  country_of_origin: string | null
  weight_grams: number | null
  packaging_type: string | null
  stock_available: number | null
}

export type DestinationInfo = {
  code: string
  name: string
  is_active: boolean
  is_export_destination: boolean
  currency_code: string
  default_min_days: number | null
  default_max_days: number | null
  duty_display_text: string | null
}

export type EstimateResult = {
  ok: boolean
  blocked: boolean
  message: string | null
  issues: { product_id: string; variant_id: string | null; title: string; action: LineAction; code: string | null; reason: string }[]
  destination: DestinationInfo | null
  display_currency: {
    code: string
    rate_to_inr: number
    rate_source: string
    rate_captured_at: string | null
  }
  charge_currency: "INR"
  fx: {
    base: "INR"
    quote: string
    rate_to_inr: number
    rate_source: string
    rate_captured_at: string | null
  }
  lines: ResolvedLine[]
  breakdown: { base: Breakdown; display: Breakdown }
  shipping: {
    method: "manual"
    allowed: boolean
    blocked_reason: string | null
    min_days: number | null
    max_days: number | null
  }
  internal: {
    country_code: string
    shipping_rule: FeeRule
    landed_fees_inr: number
    display_code: string
    rate_to_inr: number
    rate_source: string
    rate_captured_at: string | null
    buyer_type: "individual" | "business"
  }
}

export const toNumber = (value: unknown): number => {
  if (typeof value === "number") return value
  if (value && typeof value === "object" && "value" in (value as any)) return Number((value as any).value)
  return Number(value ?? 0)
}

export async function resolveBuyerType(
  scope: any,
  customerId?: string | null
): Promise<"individual" | "business"> {
  if (!customerId) return "individual"
  const buyer = scope.resolve("buyer") as any
  const [profile] = await buyer.listBuyerProfiles({ customer_id: customerId })
  if (!profile || profile.buyer_type !== "business") return "individual"
  const [business] = await buyer.listBusinessProfiles({ customer_id: customerId })
  return business?.verified ? "business" : "individual"
}

async function variantStock(scope: any, variantIds: string[]): Promise<Map<string, number | null>> {
  const map = new Map<string, number | null>()
  if (!variantIds.length) return map
  const knex = scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const placeholders = variantIds.map(() => "?").join(",")
  const result = await knex.raw(
    `select pvii.variant_id,
            sum(greatest(0, coalesce(il.stocked_quantity, 0) - coalesce(il.reserved_quantity, 0))) as available,
            max(coalesce(pvii.required_quantity, 1)) as required_quantity
       from product_variant_inventory_item pvii
       join inventory_level il on il.inventory_item_id = pvii.inventory_item_id and il.deleted_at is null
      where pvii.deleted_at is null and pvii.variant_id in (${placeholders})
      group by pvii.variant_id`,
    variantIds
  )
  for (const row of result.rows ?? []) {
    const required = Math.max(1, toNumber(row.required_quantity))
    map.set(row.variant_id, Math.floor(toNumber(row.available) / required))
  }
  return map
}

export async function resolveCheckoutEstimate(
  scope: any,
  input: {
    items: EstimateItemInput[]
    countryCode?: string | null
    currencyCode?: string | null
    buyerType?: "individual" | "business"
  }
): Promise<EstimateResult> {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const taxonomy = scope.resolve("taxonomy") as any
  const catalog = scope.resolve("catalog_extension") as any
  const pricing = scope.resolve("pricing_extension") as any
  const shipping = scope.resolve("shipping") as any

  const countryCode = String(input.countryCode ?? "IN").trim().toUpperCase()
  const now = new Date()
  const capturedAt = now.toISOString()
  const buyerType = input.buyerType ?? "individual"

  const [currencies, countries] = await Promise.all([
    taxonomy.listTaxonomyCurrencies({ is_active: true }),
    taxonomy.listTaxonomyCountries({ code: countryCode }),
  ])
  const currencyRows = (currencies as any[]) ?? []
  const byCode = new Map(currencyRows.map((c) => [String(c.code).toLowerCase(), c]))
  const rates: Record<string, number> = {}
  for (const c of currencyRows) rates[String(c.code).toLowerCase()] = toNumber(c.rate_to_inr)
  const countryRow = (countries as any[])[0] ?? null

  const destination: DestinationInfo | null = countryRow
    ? {
        code: countryCode,
        name: countryRow.name,
        is_active: Boolean(countryRow.is_active),
        is_export_destination: Boolean(countryRow.is_export_destination),
        currency_code: String(countryRow.currency_code ?? "inr").toLowerCase(),
        default_min_days: countryRow.default_shipping_min_days ?? null,
        default_max_days: countryRow.default_shipping_max_days ?? null,
        duty_display_text: countryRow.duty_display_text ?? null,
      }
    : null

  const requestedCurrency = String(input.currencyCode ?? "").trim().toLowerCase()
  const fallbackCurrency = countryRow ? String(countryRow.currency_code ?? "inr").toLowerCase() : "inr"
  const displayCode = byCode.has(requestedCurrency)
    ? requestedCurrency
    : byCode.has(fallbackCurrency)
      ? fallbackCurrency
      : "inr"
  const displayRow = byCode.get(displayCode)
  const rateToInr = displayCode === "inr" ? 1 : toNumber(displayRow?.rate_to_inr ?? 1) || 1
  const rateSource = displayRow?.rate_source ? String(displayRow.rate_source) : "manual"
  const rateCapturedAt = displayRow?.rate_updated_at
    ? new Date(displayRow.rate_updated_at).toISOString()
    : capturedAt
  const fx = {
    base: "INR" as const,
    quote: displayCode.toUpperCase(),
    rate_to_inr: rateToInr,
    rate_source: rateSource,
    rate_captured_at: rateCapturedAt,
  }

  const rulesForCountry = countryRow
    ? await shipping.listCountryShippingRules({ country_code: countryCode })
    : []
  const countryRule =
    (rulesForCountry as any[]).find((r) => !r.business_model) ?? (rulesForCountry as any[])[0] ?? null

  let destinationBlocked: string | null = null
  if (!countryRow || !countryRow.is_active) {
    destinationBlocked = `We do not ship to ${countryCode} yet.`
  } else if (countryCode !== "IN" && !countryRow.is_export_destination) {
    destinationBlocked = `International shipping to ${countryRow.name} is not available yet.`
  } else if (countryRule && countryRule.is_allowed === false) {
    destinationBlocked = countryRule.blocked_reason || `Shipping to ${countryRow.name} is currently unavailable.`
  }

  const feeRule: FeeRule = {
    is_allowed: countryRule ? countryRule.is_allowed : true,
    shipping_fee: toNumber(countryRule?.shipping_fee ?? 0),
    handling_fee: toNumber(countryRule?.handling_fee ?? 0),
    duty_pct: toNumber(countryRule?.duty_pct ?? 0),
    tax_pct: toNumber(countryRule?.tax_pct ?? 0),
    blocked_reason: countryRule?.blocked_reason ?? null,
  }

  const items = (input.items ?? []).filter((i) => i && i.product_id)
  const productIds = Array.from(new Set(items.map((i) => i.product_id).filter(Boolean)))
  const { data: products } = productIds.length
    ? await query.graph({
        entity: "product",
        fields: [
          "id",
          "handle",
          "title",
          "variants.id",
          "variants.prices.amount",
          "variants.prices.currency_code",
          "product_export_compliance.*",
          "product_domestic_compliance.*",
        ],
        filters: { id: { $in: productIds } },
      })
    : { data: [] as any[] }
  const productById = new Map((products as any[]).map((p) => [p.id, p]))

  const [extensions, availability, rules] = productIds.length
    ? await Promise.all([
        catalog.listProductExtensions({ product_id: { $in: productIds } }),
        catalog.listProductCountryAvailabilities({ product_id: { $in: productIds } }),
        pricing.listProductPriceRules({ product_id: { $in: productIds }, status: "approved" }),
      ])
    : [[], [], []]
  const extByProduct = new Map((extensions as any[]).map((e) => [e.product_id, e]))
  const rulesByProduct = new Map<string, any[]>()
  for (const rule of rules as any[]) {
    const bucket = rulesByProduct.get(rule.product_id) ?? []
    bucket.push(rule)
    rulesByProduct.set(rule.product_id, bucket)
  }
  const availByProduct = new Map<string, any[]>()
  for (const row of availability as any[]) {
    const bucket = availByProduct.get(row.product_id) ?? []
    bucket.push(row)
    availByProduct.set(row.product_id, bucket)
  }

  const variantIds = items
    .map((item) => {
      const product = productById.get(item.product_id)
      return item.variant_id ?? product?.variants?.[0]?.id ?? null
    })
    .filter((id): id is string => Boolean(id))
  const stockByVariant = await variantStock(scope, Array.from(new Set(variantIds)))

  const lines: ResolvedLine[] = items.map((item) => {
    const quantity = Number(item.quantity) || 0
    const product = productById.get(item.product_id)
    const ext = product ? extByProduct.get(product.id) : null
    const productVariants: any[] = product?.variants ?? []
    const variant = item.variant_id
      ? productVariants.find((v) => v.id === item.variant_id) ?? productVariants[0]
      : productVariants[0]
    const variantId = variant?.id ?? item.variant_id ?? null
    const prices: any[] = variant?.prices ?? []
    const inrPrice = prices.find((p) => String(p.currency_code).toLowerCase() === "inr") ?? prices[0]
    const retail = Math.round(toNumber(inrPrice?.amount ?? inrPrice?.raw_amount?.value ?? 0))
    const title = product?.title ?? "Unavailable product"
    const unitCode = ext?.unit_code ?? "piece"
    const exp = product?.product_export_compliance
    const dom = product?.product_domestic_compliance

    if (!product || !variant) {
      return {
        product_id: item.product_id,
        variant_id: variantId,
        handle: product?.handle ?? null,
        title,
        quantity,
        unit_code: unitCode,
        unit_label: unitCode,
        moq: ext?.moq ?? 1,
        max_qty_per_order: ext?.max_qty_per_order ?? null,
        rfq_only: Boolean(ext?.rfq_only),
        rfq_required_above: ext?.rfq_required_above ?? null,
        retail_price: retail,
        unit_price: retail,
        price_source: "retail",
        price_rule_id: null,
        line_total: 0,
        display_unit_price: 0,
        display_line_total: 0,
        action: "blocked",
        code: "unavailable",
        reason: "This product is no longer available.",
        hs_code: null,
        gst_rate: null,
        country_of_origin: "IN",
        weight_grams: null,
        packaging_type: null,
        stock_available: null,
      }
    }

    const productAvail = availByProduct.get(product.id) ?? []
    const row = productAvail.find((a) => String(a.country_code).toUpperCase() === countryCode)
    const available = countryRow
      ? isProductAvailable(productAvail, countryCode) && !destinationBlocked
      : false
    const verificationReason =
      row && row.verification_status && row.verification_status !== "verified"
        ? row.verification_status === "rejected"
          ? "This product is not approved for this destination."
          : "This product is awaiting destination compliance verification."
        : null
    const restrictionReason =
      row?.restriction_reason ?? verificationReason ?? destinationBlocked ?? null

    const picked = resolvePrice({
      retailPriceInr: retail,
      quantity,
      buyerType,
      rules: (rulesByProduct.get(product.id) ?? []) as any,
      variantId,
      rates,
      now,
    })
    const stockAvailable = variantId && stockByVariant.has(variantId) ? stockByVariant.get(variantId)! : null
    const validation = validateOrderLine({
      quantity,
      moq: ext?.moq ?? 1,
      maxQty: ext?.max_qty_per_order ?? null,
      rfqOnly: ext?.rfq_only ?? false,
      rfqRequiredAbove: ext?.rfq_required_above ?? null,
      available,
      restrictionReason: available ? null : restrictionReason || "This product is not available for delivery to this destination.",
      stockAvailable,
    })
    const unitPrice = picked.unit_price
    const lineTotal = unitPrice * quantity
    return {
      product_id: product.id,
      variant_id: variantId,
      handle: product.handle,
      title,
      quantity,
      unit_code: unitCode,
      unit_label: unitCode,
      moq: ext?.moq ?? 1,
      max_qty_per_order: ext?.max_qty_per_order ?? null,
      rfq_only: Boolean(ext?.rfq_only),
      rfq_required_above: ext?.rfq_required_above ?? null,
      retail_price: retail,
      unit_price: unitPrice,
      price_source: picked.price_source,
      price_rule_id: picked.price_rule_id,
      line_total: lineTotal,
      display_unit_price: convertFromInr(unitPrice, rateToInr),
      display_line_total: convertFromInr(lineTotal, rateToInr),
      action: validation.action,
      code: validation.code,
      reason: validation.reason,
      hs_code: exp?.hs_code ?? dom?.hsn_code ?? null,
      gst_rate: dom?.gst_rate ?? null,
      country_of_origin: exp?.origin_country ?? "IN",
      weight_grams: ext?.weight_grams ?? null,
      packaging_type: ext?.packaging_type ?? null,
      stock_available: stockAvailable,
    }
  })

  const productTotalInr = lines
    .filter((line) => line.action === "checkout")
    .reduce((sum, line) => sum + line.line_total, 0)
  const baseBreakdown = landedFeesInr(productTotalInr, feeRule)
  const displayBreakdown = convertBreakdown(baseBreakdown, rateToInr)

  const issues = lines
    .filter((line) => line.action !== "checkout")
    .map((line) => ({
      product_id: line.product_id,
      variant_id: line.variant_id,
      title: line.title,
      action: line.action,
      code: line.code,
      reason: line.reason || "This line cannot be checked out.",
    }))
  if (destinationBlocked && !issues.length) {
    issues.push({
      product_id: "",
      variant_id: null,
      title: "Destination",
      action: "blocked",
      code: "destination",
      reason: destinationBlocked,
    })
  }
  const blocked = Boolean(destinationBlocked) || issues.length > 0 || lines.length === 0
  const message = destinationBlocked ?? issues[0]?.reason ?? (lines.length === 0 ? "Your cart is empty." : null)

  return {
    ok: !blocked,
    blocked,
    message,
    issues,
    destination,
    display_currency: {
      code: fx.quote,
      rate_to_inr: fx.rate_to_inr,
      rate_source: fx.rate_source,
      rate_captured_at: fx.rate_captured_at,
    },
    charge_currency: "INR",
    fx,
    lines,
    breakdown: { base: baseBreakdown, display: displayBreakdown },
    shipping: {
      method: "manual",
      allowed: !destinationBlocked,
      blocked_reason: destinationBlocked,
      min_days: countryRule?.min_days ?? destination?.default_min_days ?? null,
      max_days: countryRule?.max_days ?? destination?.default_max_days ?? null,
    },
    internal: {
      country_code: countryCode,
      shipping_rule: feeRule,
      landed_fees_inr:
        baseBreakdown.shipping_total + baseBreakdown.handling_total + baseBreakdown.tax_total + baseBreakdown.duty_estimate,
      display_code: displayCode,
      rate_to_inr: rateToInr,
      rate_source: rateSource,
      rate_captured_at: rateCapturedAt,
      buyer_type: buyerType,
    },
  }
}

export function publicEstimate(result: EstimateResult) {
  const { internal: _internal, ...rest } = result
  return rest
}
