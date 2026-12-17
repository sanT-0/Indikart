// Writes the immutable Phase 3 order snapshots: order_finance, order_line_extension,
// and the initial order_status_history row. Idempotent per order.
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { ensureOrderBusinessModel } from "./business-models"

const raw = (n: number) => ({ value: String(Math.round(n)), precision: 20 })
const num = (v: unknown): number => {
  if (typeof v === "number") return v
  if (v && typeof v === "object" && "value" in (v as any)) return Number((v as any).value)
  return Number(v ?? 0)
}

export async function captureOrderSnapshots(
  container: any,
  orderId: string
): Promise<{ skipped: boolean; reason?: string }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const ext = container.resolve("order_extension") as any
  const catalog = container.resolve("catalog_extension") as any

  const existing = await ext.listOrderFinances({ order_id: orderId })
  if (existing.length) return { skipped: true, reason: "already_captured" }

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "email",
      "customer_id",
      "created_at",
      "currency_code",
      "item_total",
      "shipping_total",
      "tax_total",
      "total",
      "metadata",
      "shipping_address.country_code",
      "shipping_address.postal_code",
      "items.id",
      "items.product_id",
      "items.variant_id",
      "items.product_handle",
      "items.product_title",
      "items.variant_title",
      "items.quantity",
      "items.unit_price",
      "items.total",
      "items.metadata",
    ],
    filters: { id: orderId },
  })
  const order = (data as any[])[0]
  if (!order) return { skipped: true, reason: "not_found" }

  const meta = order.metadata?.indikartz_checkout ?? null
  const orderCurrency = String(order.currency_code ?? "inr").toLowerCase()
  const items: any[] = order.items ?? []
  const orderItems = items.map((item) => {
    const lineMeta =
      (meta?.lines ?? []).find(
        (l: any) => l.product_id === item.product_id && (!l.variant_id || l.variant_id === item.variant_id)
      ) ?? (meta?.lines ?? []).find((l: any) => l.product_id === item.product_id)
    const quantity = Number(item.quantity) || 0
    const unitPrice = Math.round(Number(item.unit_price) || 0)
    const total =
      Math.round(Number(item.total) || 0) ||
      Math.round(Number(lineMeta?.line_total ?? unitPrice * quantity) || unitPrice * quantity)
    return { item, lineMeta, quantity, unitPrice, total }
  })

  const productFromItems = orderItems.reduce((sum, row) => sum + row.total, 0)
  const product = Math.round(Number(order.item_total ?? productFromItems) || productFromItems)
  const base = meta?.breakdown?.base ?? null
  let shipping = Math.round(Number(base?.shipping_total ?? order.shipping_total ?? 0) || 0)
  let handling = Math.round(Number(base?.handling_total ?? 0) || 0)
  let tax = Math.round(Number(base?.tax_total ?? order.tax_total ?? 0) || 0)
  let duty = Math.round(Number(base?.duty_estimate ?? 0) || 0)
  const total = Math.round(Number(order.total ?? product + shipping + handling + tax + duty) || 0)
  const drift = total - (product + shipping + handling + tax + duty)
  if (drift !== 0) shipping += drift

  const displayCode = String(meta?.display_currency ?? meta?.fx?.quote ?? orderCurrency).toLowerCase()
  const rateToInr = Number(meta?.fx?.rate_to_inr ?? 1) || 1
  const rateSource = String(meta?.fx?.rate_source ?? "manual")
  const capturedAtRaw = meta?.fx?.rate_captured_at ?? new Date().toISOString()
  const capturedAt = new Date(capturedAtRaw)
  const nowIso = new Date().toISOString()
  const snapshot = {
    source: meta ? "prepared" : "fallback",
    destination_country_code:
      meta?.country_code ?? String(order.shipping_address?.country_code ?? "IN").toUpperCase(),
    postal_code: meta?.postal_code ?? order.shipping_address?.postal_code ?? null,
    destination: meta?.destination ?? null,
    display_currency_code: displayCode.toUpperCase(),
    fx: {
      base: "INR",
      quote: displayCode.toUpperCase(),
      rate_to_inr: rateToInr,
      rate_source: rateSource,
      rate_captured_at: Number.isNaN(capturedAt.getTime()) ? nowIso : capturedAt.toISOString(),
    },
    base_totals: {
      product_total: product,
      shipping_total: shipping,
      handling_total: handling,
      tax_total: tax,
      duty_estimate: duty,
      grand_total: total,
    },
    display_totals: meta?.breakdown?.display ?? null,
    shipping: meta?.shipping ?? null,
    lines: meta?.lines ?? [],
    order_total: total,
    captured_at: nowIso,
  }

  const initialModel = meta?.business_model === "merchant_exporter" ? "merchant_exporter" : "marketplace"
  const initialSeller = initialModel === "merchant_exporter" ? "indikartz" : "vendor"

  await ext.createOrderFinances({
    order_id: order.id,
    business_model: initialModel,
    currency_code: orderCurrency,
    display_currency_code: displayCode,
    base_currency: "INR",
    exchange_rate: rateToInr,
    rate_source: rateSource,
    rate_captured_at: Number.isNaN(capturedAt.getTime()) ? new Date(nowIso) : capturedAt,
    product_total: product,
    raw_product_total: raw(product),
    shipping_total: shipping,
    raw_shipping_total: raw(shipping),
    handling_total: handling,
    raw_handling_total: raw(handling),
    tax_total: tax,
    raw_tax_total: raw(tax),
    duty_estimate: duty,
    raw_duty_estimate: raw(duty),
    platform_fee: 0,
    raw_platform_fee: raw(0),
    grand_total: total,
    raw_grand_total: raw(total),
    seller_type: initialSeller,
    settlement_responsibility: initialSeller,
    snapshot,
  })

  const productIds = Array.from(
    new Set(orderItems.map((row) => row.item.product_id).filter((id) => typeof id === "string"))
  )
  const extRows: any[] = productIds.length
    ? await catalog.listProductExtensions({ product_id: { $in: productIds } })
    : []
  const extByProduct = new Map(extRows.map((row: any) => [row.product_id, row]))
  const { data: products } = productIds.length
    ? await query.graph({
        entity: "product",
        fields: ["id", "product_export_compliance.*", "product_domestic_compliance.*"],
        filters: { id: { $in: productIds } },
      })
    : { data: [] as any[] }
  const productById = new Map((products as any[]).map((p) => [p.id, p]))

  const lineRows = orderItems.map(({ item, lineMeta, quantity, unitPrice, total: lineTotal }) => {
    const extRow = extByProduct.get(item.product_id)
    const product = productById.get(item.product_id)
    const exp = product?.product_export_compliance
    const dom = product?.product_domestic_compliance
    const unitCode = lineMeta?.unit_code ?? extRow?.unit_code ?? "piece"
    return {
      order_id: order.id,
      order_line_item_id: item.id,
      product_id: item.product_id,
      variant_id: item.variant_id ?? null,
      vendor_id: lineMeta?.vendor_id ?? null,
      price_rule_id: lineMeta?.price_rule_id ?? null,
      unit_code: unitCode,
      unit_label: lineMeta?.unit_label ?? unitCode,
      requested_qty: Math.round(Number(lineMeta?.quantity ?? quantity) || quantity),
      hs_code: lineMeta?.hs_code ?? exp?.hs_code ?? dom?.hsn_code ?? null,
      gst_rate: lineMeta?.gst_rate ?? dom?.gst_rate ?? null,
      country_of_origin: lineMeta?.country_of_origin ?? exp?.origin_country ?? "IN",
      weight_grams: lineMeta?.weight_grams ?? extRow?.weight_grams ?? null,
      packaging_type: lineMeta?.packaging_type ?? extRow?.packaging_type ?? null,
      price_snapshot: {
        unit_price: unitPrice,
        quantity,
        line_total: lineTotal,
        retail_price: lineMeta?.retail_price ?? null,
        price_source: lineMeta?.price_source ?? "retail",
        price_rule_id: lineMeta?.price_rule_id ?? null,
        currency_code: orderCurrency,
        display_unit_price: lineMeta?.display_unit_price ?? null,
        display_currency: displayCode.toUpperCase(),
        resolved_at: nowIso,
      },
    }
  })

  if (lineRows.length) {
    await ext.createOrderLineExtensions(lineRows)
  }

  await ext.createOrderStatusHistories([
    {
      order_id: order.id,
      scope: "order",
      status: String(order.status ?? "pending"),
      note: "Order placed",
      changed_by: order.customer_id ? "customer" : "guest",
    },
  ])

  try {
    await ensureOrderBusinessModel(container, order.id)
  } catch {
    // Model assignment can also be created lazily from the admin order page.
  }

  return { skipped: false }
}
