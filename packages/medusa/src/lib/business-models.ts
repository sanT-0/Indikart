// Phase 5 shared rules: order business-model assignment/locking, merchant-exporter
// margin math, supplier purchase-order numbering and marketplace commission split.
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export type BusinessModel = "marketplace" | "merchant_exporter"

export const numVal = (v: unknown): number => {
  if (typeof v === "number") return v
  if (v && typeof v === "object" && "value" in (v as any)) return Number((v as any).value)
  return Number(v ?? 0)
}

export const raw = (n: number) => ({ value: String(Math.round(n)), precision: 20 })

export function bigFields(name: string, n: number): Record<string, any> {
  return { [name]: Math.round(n), [`raw_${name}`]: raw(n) }
}

export function fiscalYearLabel(date: Date): string {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const start = month >= 3 ? year : year - 1
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`
}

export function formatPoNumber(sequence: number, date: Date): string {
  return `PO/${fiscalYearLabel(date)}/${String(sequence).padStart(6, "0")}`
}

export function parsePoSequence(numbers: string[], date: Date): number {
  const prefix = `PO/${fiscalYearLabel(date)}/`
  return numbers.reduce((max, number) => {
    if (!number.startsWith(prefix)) return max
    const seq = Number(number.slice(prefix.length))
    return Number.isFinite(seq) ? Math.max(max, seq) : max
  }, 0)
}

export function validateModelChange(input: {
  currentModel: string | null
  locked: boolean
  newModel: string
  reason?: string | null
}): { ok: true } | { ok: false; error: string } {
  if (input.newModel !== "marketplace" && input.newModel !== "merchant_exporter") {
    return { ok: false, error: "Model must be marketplace or merchant_exporter." }
  }
  if (input.currentModel === input.newModel) {
    return { ok: false, error: "This order already uses that business model." }
  }
  if (input.locked && !String(input.reason ?? "").trim()) {
    return { ok: false, error: "A reason is required to change a locked order model." }
  }
  return { ok: true }
}

export function merchantMargin(input: {
  revenue: number
  supplierCost: number
  shippingExpense: number
  handlingExpense: number
  otherExpenses: number
  refunds: number
  adjustments?: number
}): { gross_margin: number; margin_pct: number } {
  const gross =
    input.revenue -
    input.supplierCost -
    input.shippingExpense -
    input.handlingExpense -
    input.otherExpenses -
    input.refunds +
    (input.adjustments ?? 0)
  const pct = input.revenue > 0 ? (gross / input.revenue) * 100 : 0
  return { gross_margin: gross, margin_pct: Math.round(pct * 10000) / 10000 }
}

export function marketplaceSplit(
  saleAmount: number,
  commissionRatePct: number,
  tdsRatePct = 1
): { sale: number; commission: number; tds: number; net: number } {
  const sale = Math.round(saleAmount)
  const commission = Math.round((sale * Number(commissionRatePct || 0)) / 100)
  const tds = Math.round((sale * Number(tdsRatePct || 0)) / 100)
  return { sale, commission, tds, net: sale - commission - tds }
}

export function refundKindFor(amount: number, orderTotal: number, alreadyRefunded = 0): "full" | "partial" {
  return Math.round(amount) + Math.round(alreadyRefunded) >= Math.round(orderTotal) ? "full" : "partial"
}

// Supplier PO status machine. `received` is only reached via goods receipt.
export const PO_TRANSITIONS: Record<string, string[]> = {
  draft: ["sent", "confirmed", "rejected", "cancelled"],
  sent: ["confirmed", "rejected", "cancelled"],
  confirmed: ["ready", "dispatched", "cancelled"],
  ready: ["dispatched", "cancelled"],
  dispatched: ["received"],
  received: [],
  rejected: [],
  cancelled: [],
}

export const SUPPLIER_PO_TARGETS = ["confirmed", "rejected", "ready", "dispatched"]

export function canPoTransition(from: string, to: string, actor: "admin" | "supplier" = "admin"): boolean {
  if (actor === "supplier" && !SUPPLIER_PO_TARGETS.includes(to)) return false
  return Boolean(PO_TRANSITIONS[from]?.includes(to))
}

// Fraction of a ledger line reversed by this refund. When refunding specific
// quantities, `remainingQty` is what is still refundable on the line.
export function refundRatio(input: {
  refundAmount: number
  remainingTotal: number
  refundedQty?: number | null
  remainingQty?: number | null
}): number {
  if (input.refundedQty != null && input.remainingQty != null) {
    if (input.remainingQty <= 0) return 1
    return Math.min(1, Math.max(0, input.refundedQty / input.remainingQty))
  }
  if (input.remainingTotal <= 0) return 1
  return Math.min(1, Math.max(0, input.refundAmount / input.remainingTotal))
}

export function reduceLedgerRow(
  row: { sale_amount: number; commission_amount: number; tds_amount: number; net_amount: number },
  ratio: number
) {
  const keep = Math.max(0, 1 - Math.min(1, Math.max(0, ratio)))
  return {
    sale_amount: Math.round(row.sale_amount * keep),
    commission_amount: Math.round(row.commission_amount * keep),
    tds_amount: Math.round(row.tds_amount * keep),
    net_amount: Math.round(row.net_amount * keep),
    reversed: keep <= 0,
  }
}

// Applies a processed refund to marketplace ledger rows (updates unsettled
// rows, records clawback adjustments for rows already in a payout) or
// recomputes merchant-exporter margin.
export async function applyProcessedRefund(
  scope: any,
  refund: any,
  actorId?: string | null,
  adjustmentRows?: any[]
) {
  const ext = scope.resolve("order_extension") as any

  if (refund.business_model === "merchant_exporter") {
    await recomputeMerchantFinance(scope, refund.order_id)
    return { reversed_ledgers: 0, adjustments: 0 }
  }

  const payoutService = scope.resolve("payout") as any
  const ledger = ((await payoutService.listPayoutLedgers({ order_id: refund.order_id })) as any[])
  const active = ledger.filter((r) => r.status !== "reversed")
  if (!active.length) return { reversed_ledgers: 0, adjustments: 0 }

  const [items, allRefunds] = await Promise.all([
    ext.listOrderRefundItems({ refund_id: refund.id }),
    ext.listOrderRefunds({ order_id: refund.order_id }),
  ])
  const processedOtherIds = (allRefunds as any[])
    .filter((r) => r.status === "processed" && r.id !== refund.id)
    .map((r) => r.id)
  const otherItems = processedOtherIds.length
    ? ((await ext.listOrderRefundItems({ refund_id: { $in: processedOtherIds } })) as any[])
    : []
  const priorAmount = (allRefunds as any[])
    .filter((r) => r.status === "processed" && r.id !== refund.id)
    .reduce((sum, r) => sum + numVal(r.amount), 0)

  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "total", "items.id", "items.quantity"],
    filters: { id: refund.order_id },
  })
  const order = (orders as any[])[0]
  const orderTotal = numVal(order?.total) || numVal((await ext.listOrderFinances({ order_id: refund.order_id }))[0]?.grand_total)
  const amount = numVal(refund.amount)

  const lineQty = new Map<string, number>((order?.items ?? []).map((i: any) => [i.id, Number(i.quantity ?? 0)]))
  const qtyByLine = new Map<string, number>()
  for (const item of items as any[]) {
    qtyByLine.set(item.order_line_item_id, (qtyByLine.get(item.order_line_item_id) ?? 0) + Number(item.quantity ?? 0))
  }
  const priorQtyByLine = new Map<string, number>()
  for (const item of otherItems as any[]) {
    priorQtyByLine.set(
      item.order_line_item_id,
      (priorQtyByLine.get(item.order_line_item_id) ?? 0) + Number(item.quantity ?? 0)
    )
  }
  const hasLineItems = qtyByLine.size > 0
  const remainingTotal = Math.max(0, orderTotal - priorAmount)

  let reversed = 0
  let adjustments = 0
  for (const row of active) {
    const ratio = hasLineItems
      ? refundRatio({
          refundAmount: amount,
          remainingTotal,
          refundedQty: qtyByLine.get(row.line_item_id) ?? 0,
          remainingQty: Math.max(0, (lineQty.get(row.line_item_id) ?? 0) - (priorQtyByLine.get(row.line_item_id) ?? 0)),
        })
      : refundRatio({ refundAmount: amount, remainingTotal })
    if (ratio <= 0) continue

    const next = reduceLedgerRow(
      {
        sale_amount: numVal(row.sale_amount),
        commission_amount: numVal(row.commission_amount),
        tds_amount: numVal(row.tds_amount),
        net_amount: numVal(row.net_amount),
      },
      ratio
    )

    if (!row.payout_id) {
      await payoutService.updatePayoutLedgers({
        id: row.id,
        status: next.reversed ? "reversed" : row.status,
        refund_id: refund.id,
        ...bigFields("sale_amount", next.sale_amount),
        ...bigFields("commission_amount", next.commission_amount),
        ...bigFields("tds_amount", next.tds_amount),
        ...bigFields("net_amount", next.net_amount),
      })
    } else {
      // Already grouped into a payout: record a clawback for the next settlement.
      const clawback = numVal(row.net_amount) - next.net_amount
      if (clawback > 0) {
        const adjustment = await payoutService.createSettlementAdjustments({
          vendor_id: row.vendor_id,
          payout_id: row.payout_id,
          order_id: refund.order_id,
          refund_id: refund.id,
          ...bigFields("amount", -clawback),
          reason: `Refund ${refund.id} on order ${refund.order_id}`,
          created_by: actorId ?? "system",
        })
        adjustmentRows?.push({ ...adjustment, amount: numVal(adjustment.amount) })
        adjustments++
      }
      await payoutService.updatePayoutLedgers({
        id: row.id,
        refund_id: refund.id,
        ...(next.reversed ? { status: "reversed" } : {}),
        ...bigFields("sale_amount", next.sale_amount),
        ...bigFields("commission_amount", next.commission_amount),
        ...bigFields("tds_amount", next.tds_amount),
        ...bigFields("net_amount", next.net_amount),
      })
    }
    if (next.reversed) reversed++
  }
  return { reversed_ledgers: reversed, adjustments }
}

// Ratio of an order's total that has already been refunded (processed).
export async function processedRefundRatio(scope: any, orderId: string, orderTotal: number): Promise<number> {
  if (orderTotal <= 0) return 0
  const ext = scope.resolve("order_extension") as any
  const refunds = (await ext.listOrderRefunds({ order_id: orderId })) as any[]
  const processed = refunds.filter((r) => r.status === "processed").reduce((sum, r) => sum + numVal(r.amount), 0)
  return Math.min(1, Math.max(0, processed / orderTotal))
}

async function ensureVendorAcceptance(scope: any, orderId: string, vendorId: string) {
  const vendorService = scope.resolve("vendor") as any
  const [existing] = await vendorService.listVendorOrderAcceptances({ order_id: orderId, vendor_id: vendorId })
  if (existing) return existing
  return vendorService.createVendorOrderAcceptances({ order_id: orderId, vendor_id: vendorId, status: "pending" })
}

async function vendorIdsForOrder(scope: any, orderId: string): Promise<string[]> {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = scope.resolve("order_extension") as any
  const lines = await ext.listOrderLineExtensions({ order_id: orderId })
  let ids = [...new Set((lines as any[]).map((l) => l.vendor_id).filter(Boolean))] as string[]
  if (ids.length) return ids

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "items.product_id"],
    filters: { id: orderId },
  })
  const productIds = [...new Set(((orders as any[])[0]?.items ?? []).map((i: any) => i.product_id).filter(Boolean))] as string[]
  if (!productIds.length) return []
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "vendor.id"],
    filters: { id: { $in: productIds } },
  })
  ids = [...new Set((products as any[]).map((p) => p.vendor?.id).filter(Boolean))] as string[]
  return ids
}

async function queueOutbox(scope: any, input: {
  template: string
  recipient_type: string
  recipient_id?: string | null
  recipient_email: string
  subject: string
  payload?: Record<string, unknown> | null
  entity_type?: string | null
  entity_id?: string | null
}) {
  const email = String(input.recipient_email ?? "").trim().toLowerCase()
  if (!email || !email.includes("@")) return
  const rfqService = scope.resolve("rfq") as any
  const existing = await rfqService.listNotificationOutboxes({
    template: input.template,
    entity_type: input.entity_type ?? "order",
    entity_id: input.entity_id ?? null,
    recipient_email: email,
  })
  if ((existing as any[]).some((row) => row.status !== "skipped")) return
  await rfqService.createNotificationOutboxes({
    channel: "email",
    template: input.template,
    recipient_type: input.recipient_type,
    recipient_id: input.recipient_id ?? null,
    recipient_email: email,
    subject: input.subject,
    payload: input.payload ?? null,
    status: "queued",
    entity_type: input.entity_type ?? "order",
    entity_id: input.entity_id ?? null,
  })
}

export function paymentStatusAfterRefunds(
  paymentAmount: number,
  refundedTotal: number,
  currentStatus?: string | null
): "refunded" | "partially_refunded" {
  if (currentStatus === "refunded") return "refunded"
  return paymentAmount > 0 && refundedTotal >= paymentAmount ? "refunded" : "partially_refunded"
}

// Refund processing must target a captured payment, never a newer pending/failed
// retry row. Legacy orders with no records at all and manual dev orders keep
// the manual fallback.
export function selectRefundPaymentRecord(records: any[]): { record: any | null; blocked: boolean } {
  const sorted = [...(Array.isArray(records) ? records : [])].sort(
    (a, b) => new Date(b?.created_at ?? 0).getTime() - new Date(a?.created_at ?? 0).getTime()
  )
  const captured = sorted.find((row) => ["captured", "partially_refunded"].includes(String(row?.status ?? "")))
  if (captured) return { record: captured, blocked: false }
  // Any real provider intent that is still pending/failed blocks the manual
  // fallback so local ledger reversals cannot substitute for a provider refund.
  if (sorted.some((row) => row?.provider && row.provider !== "manual")) {
    return { record: null, blocked: true }
  }
  const manual = sorted.find((row) => row?.provider === "manual")
  if (manual) return { record: manual, blocked: false }
  return { record: null, blocked: false }
}

export function isStripeCheckoutOrder(orderMetadata: unknown): boolean {
  const metadata = (orderMetadata ?? {}) as Record<string, unknown>
  return String(metadata.payment_method ?? "").trim().toLowerCase() === "stripe"
}

// Prepaid online checkout orders (Stripe or Razorpay) defer order confirmation
// and vendor work until the provider capture is recorded.
export function isOnlineCheckoutOrder(orderMetadata: unknown): boolean {
  const metadata = (orderMetadata ?? {}) as Record<string, unknown>
  const method = String(metadata.payment_method ?? "").trim().toLowerCase()
  return method === "stripe" || method === "razorpay"
}

export function orderPayableProvider(
  orderMetadata: unknown,
  records: any[]
): "stripe" | "razorpay" | null {
  const list = Array.isArray(records) ? records : []
  if (
    list.some((row) =>
      ["captured", "partially_refunded", "refunded"].includes(String(row?.status ?? ""))
    )
  ) {
    return null
  }
  for (const provider of ["stripe", "razorpay"] as const) {
    if (
      list.some(
        (row) =>
          row?.provider === provider &&
          ["requires_payment", "pending", "failed"].includes(String(row?.status ?? ""))
      )
    ) {
      return provider
    }
  }
  const metadata = (orderMetadata ?? {}) as Record<string, unknown>
  const method = String(metadata.payment_method ?? "").trim().toLowerCase()
  return method === "stripe" || method === "razorpay" ? method : null
}

export function isOrderPayableByStripe(orderMetadata: unknown, records: any[]): boolean {
  return orderPayableProvider(orderMetadata, records) === "stripe"
}

export async function isAwaitingStripePayment(
  scope: any,
  orderId: string,
  knownMetadata?: unknown
): Promise<boolean> {
  try {
    let metadata = knownMetadata
    if (metadata === undefined) {
      const query = scope.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "order",
        fields: ["id", "metadata"],
        filters: { id: orderId },
      })
      metadata = (data as any[])?.[0]?.metadata
    }
    const ext = scope.resolve("order_extension") as any
    const records = ((await ext.listPaymentRecords({ order_id: orderId })) as any[]) ?? []
    const paid = records.some(
      (row) =>
        (row.provider === "stripe" || row.provider === "razorpay") &&
        ["captured", "partially_refunded", "refunded"].includes(String(row.status ?? ""))
    )
    if (paid) return false
    const onlineIntent = records.some((row) => row.provider === "stripe" || row.provider === "razorpay")
    return isOnlineCheckoutOrder(metadata) || onlineIntent
  } catch {
    return false
  }
}

export async function notifyOrderPaid(scope: any, orderId: string): Promise<void> {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "currency_code", "total"],
    filters: { id: orderId },
  })
  const order = (data as any[])?.[0]
  if (!order) return
  if (order.email) {
    await queueOrderNotification(scope, {
      template: "order.confirmed",
      recipient_type: "buyer",
      recipient_email: order.email,
      subject: `Order #${order.display_id ?? order.id} confirmed`,
      payload: {
        order_id: order.id,
        display_id: order.display_id,
        currency_code: order.currency_code,
        total: order.total,
      },
      entity_type: "order",
      entity_id: orderId,
    })
  }
  await ensureOrderBusinessModel(scope, orderId)
}

async function notifyVendors(scope: any, orderId: string, displayId: number | null) {
  if (await isAwaitingStripePayment(scope, orderId)) return
  const vendorService = scope.resolve("vendor") as any
  const vendors = await vendorService.listVendors({}, { take: 500 })
  const byId = new Map<string, any>((vendors as any[]).map((v) => [v.id, v]))
  const vendorIds = await vendorIdsForOrder(scope, orderId)
  for (const vendorId of vendorIds) {
    await ensureVendorAcceptance(scope, orderId, vendorId)
    const vendor = byId.get(vendorId)
    const email = vendor?.metadata?.login_email
    if (email) {
      await queueOutbox(scope, {
        template: "order.vendor_action_required",
        recipient_type: "vendor",
        recipient_id: vendorId,
        recipient_email: email,
        subject: `New marketplace order #${displayId ?? orderId} needs your acceptance`,
        payload: { order_id: orderId, display_id: displayId, vendor_id: vendorId },
        entity_type: "order",
        entity_id: orderId,
      })
    }
  }
}

// Returns the model row, creating it from order_finance when an older order has none.
export async function ensureOrderBusinessModel(scope: any, orderId: string): Promise<any | null> {
  const ext = scope.resolve("order_extension") as any
  const [existing] = await ext.listOrderBusinessModels({ order_id: orderId })
  if (existing) {
    if (existing.model === "marketplace") await notifyVendors(scope, orderId, null)
    return existing
  }
  const [finance] = await ext.listOrderFinances({ order_id: orderId })
  if (!finance) return null
  const model: BusinessModel = finance.business_model === "merchant_exporter" ? "merchant_exporter" : "marketplace"
  const row = await ext.createOrderBusinessModels({
    order_id: orderId,
    model,
    status: "assigned",
    assigned_by: "system",
    assigned_at: new Date(),
    previous_model: null,
  })
  await syncFinanceModel(scope, orderId, model)
  if (model === "marketplace") await notifyVendors(scope, orderId, null)
  return row
}

export async function syncFinanceModel(scope: any, orderId: string, model: BusinessModel) {
  const ext = scope.resolve("order_extension") as any
  const [finance] = await ext.listOrderFinances({ order_id: orderId })
  if (!finance) return null
  const seller = model === "merchant_exporter" ? "indikartz" : "vendor"
  const updated = await ext.updateOrderFinances({
    id: finance.id,
    business_model: model,
    seller_type: seller,
    settlement_responsibility: seller,
    snapshot: {
      ...(finance.snapshot ?? {}),
      business_model: model,
      seller_type: seller,
      settlement_responsibility: seller,
      model_updated_at: new Date().toISOString(),
    },
  })
  return updated
}

export async function recomputeMerchantFinance(scope: any, orderId: string): Promise<any | null> {
  const ext = scope.resolve("order_extension") as any
  const [finance] = await ext.listOrderFinances({ order_id: orderId })
  if (!finance) return null
  const modelRow = await ensureOrderBusinessModel(scope, orderId)
  if (!modelRow || modelRow.model !== "merchant_exporter") return null

  const expenses = (await ext.listOrderExpenses({ order_id: orderId })) as any[]
  const sumKind = (...kinds: string[]) =>
    expenses
      .filter((e) => kinds.includes(e.kind))
      .reduce((sum, e) => sum + numVal(e.amount), 0)
  const supplierCost = sumKind("supplier_cost")
  const shippingExpense = sumKind("freight")
  const handlingExpense = sumKind("handling")
  const otherExpenses = sumKind("platform_fee", "tax", "duty", "other")
  const refunds = ((await ext.listOrderRefunds({ order_id: orderId })) as any[])
    .filter((r) => r.status === "processed")
    .reduce((sum, r) => sum + numVal(r.amount), 0)
  const revenue = numVal(finance.grand_total)
  const adjustments = 0
  const margin = merchantMargin({
    revenue,
    supplierCost,
    shippingExpense,
    handlingExpense,
    otherExpenses,
    refunds,
    adjustments,
  })
  const computedAt = new Date()
  const payload = {
    order_id: orderId,
    currency_code: finance.currency_code ?? "inr",
    ...bigFields("revenue", revenue),
    ...bigFields("supplier_cost", supplierCost),
    ...bigFields("shipping_expense", shippingExpense),
    ...bigFields("handling_expense", handlingExpense),
    ...bigFields("other_expenses", otherExpenses),
    ...bigFields("refunds", refunds),
    ...bigFields("adjustments", adjustments),
    ...bigFields("gross_margin", margin.gross_margin),
    margin_pct: margin.margin_pct,
    computed_at: computedAt,
    snapshot: {
      revenue,
      supplier_cost: supplierCost,
      shipping_expense: shippingExpense,
      handling_expense: handlingExpense,
      other_expenses: otherExpenses,
      refunds,
      adjustments,
      gross_margin: margin.gross_margin,
      margin_pct: margin.margin_pct,
      computed_at: computedAt.toISOString(),
      sources: {
        expense_ids: expenses.map((e) => e.id),
      },
    },
  }
  const [existing] = await ext.listMerchantOrderFinances({ order_id: orderId })
  if (existing) {
    return ext.updateMerchantOrderFinances({ id: existing.id, ...payload })
  }
  return ext.createMerchantOrderFinances(payload)
}

// Keeps one `supplier_cost` expense row in sync with a confirmed PO.
export async function syncSupplierCostExpense(scope: any, po: any): Promise<void> {
  const ext = scope.resolve("order_extension") as any
  const active = ["confirmed", "ready", "dispatched", "received"].includes(po.status)
  const existing = ((await ext.listOrderExpenses({ purchase_order_id: po.id })) as any[]).filter(
    (e) => e.kind === "supplier_cost"
  )
  if (active) {
    const total = numVal(po.total)
    const payload = {
      order_id: po.order_id,
      purchase_order_id: po.id,
      kind: "supplier_cost",
      ...bigFields("amount", total),
      currency_code: po.currency_code ?? "inr",
      description: `Supplier PO ${po.number}`,
      incurred_at: new Date(),
      created_by: "system",
    }
    if (existing.length) {
      await ext.updateOrderExpenses({ id: existing[0].id, ...payload })
    } else {
      await ext.createOrderExpenses(payload)
    }
  } else if (existing.length) {
    await ext.deleteOrderExpenses(existing.map((e) => e.id))
  }
  const [finance] = await ext.listOrderFinances({ order_id: po.order_id })
  if (finance?.business_model === "merchant_exporter") {
    await recomputeMerchantFinance(scope, po.order_id)
  }
}

// Keeps the captured payment record's refund status in step with locally
// processed refunds (admin refund route and provider webhook both settle here).
// Swallows errors: the provider refund already happened, and the finance
// reconciliation report surfaces any status drift for follow-up.
export async function syncPaymentRefundStatus(scope: any, orderId: string): Promise<string | null> {
  try {
    const ext = scope.resolve("order_extension") as any
    const records = ((await ext.listPaymentRecords({ order_id: orderId })) as any[]) ?? []
    const target = records
      .filter((row) => ["captured", "partially_refunded", "refunded"].includes(String(row?.status ?? "")))
      .sort(
        (a, b) =>
          new Date(b?.captured_at ?? b?.created_at ?? 0).getTime() -
          new Date(a?.captured_at ?? a?.created_at ?? 0).getTime()
      )[0]
    if (!target) return null
    const refunds = ((await ext.listOrderRefunds({ order_id: orderId })) as any[]) ?? []
    const processed = refunds
      .filter((r) => r.status === "processed")
      .reduce((sum, r) => sum + numVal(r.amount), 0)
    if (processed <= 0) return String(target.status)
    const next = paymentStatusAfterRefunds(numVal(target.amount), processed, target.status)
    if (next !== target.status) {
      await ext.updatePaymentRecords({ id: target.id, status: next })
    }
    return next
  } catch {
    return null
  }
}

// Ledger/settlement side effects for a refund the provider confirmed as
// processed. Shared by the admin process route and provider webhooks (pending
// refunds finalize asynchronously).
export async function settleProcessedRefund(
  scope: any,
  refund: any
): Promise<{ adjustments: any[]; merchantFinance: any | null }> {
  if (refund.business_model === "merchant_exporter") {
    const merchantFinance = await recomputeMerchantFinance(scope, refund.order_id)
    await syncPaymentRefundStatus(scope, refund.order_id)
    return { adjustments: [], merchantFinance }
  }
  const adjustments: any[] = []
  await applyProcessedRefund(scope, refund, refund.approved_by ?? "system", adjustments)
  await syncPaymentRefundStatus(scope, refund.order_id)
  return { adjustments, merchantFinance: null }
}

export async function queueRefundProcessedNotification(scope: any, refund: any): Promise<void> {
  try {
    const query = scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "display_id", "email"],
      filters: { id: refund.order_id },
    })
    const order = (data as any[])[0]
    if (order?.email) {
      await queueOrderNotification(scope, {
        template: "order.refund_processed",
        recipient_type: "buyer",
        recipient_email: order.email,
        subject: `Refund processed for order #${order.display_id ?? order.id}`,
        payload: {
          order_id: order.id,
          display_id: order.display_id,
          amount: numVal(refund.amount),
          currency_code: refund.currency_code,
          reason: refund.reason,
        },
        entity_type: "order",
        entity_id: refund.order_id,
      })
    }
  } catch {
    // Email queuing must never block refund processing.
  }
}

export async function nextSupplierPoNumber(scope: any, now: Date = new Date()): Promise<string> {
  const supplierService = scope.resolve("supplier") as any
  const rows = await supplierService.listSupplierPurchaseOrders({}, { take: 5000 })
  const numbers = (rows as any[]).map((row) => String(row.number ?? ""))
  return formatPoNumber(parsePoSequence(numbers, now) + 1, now)
}

export async function queueOrderNotification(scope: any, input: {
  template: string
  recipient_type: string
  recipient_id?: string | null
  recipient_email: string
  subject: string
  payload?: Record<string, unknown> | null
  entity_type?: string | null
  entity_id?: string | null
}) {
  await queueOutbox(scope, input)
}

export async function writeOrderStatus(
  scope: any,
  entry: { order_id: string; scope?: string; status: string; note?: string | null; changed_by?: string | null }
) {
  const ext = scope.resolve("order_extension") as any
  await ext.createOrderStatusHistories({
    order_id: entry.order_id,
    scope: entry.scope ?? "order",
    status: entry.status,
    note: entry.note ?? null,
    changed_by: entry.changed_by ?? "system",
  })
}

export async function writeModelAudit(scope: any, actor: { id: string; email: string; role: string }, entry: {
  action: string
  order_id: string
  details?: Record<string, unknown>
}) {
  const audit = scope.resolve("admin_audit") as any
  await audit.createAdminAuditLogs({
    actor_type: "user",
    actor_id: actor.id,
    actor_email: actor.email,
    role: actor.role,
    action: entry.action,
    entity: "order",
    entity_id: entry.order_id,
    details: entry.details ?? null,
  })
}

export async function createVendorAcceptanceIfMissing(scope: any, orderId: string, vendorId: string) {
  return ensureVendorAcceptance(scope, orderId, vendorId)
}
