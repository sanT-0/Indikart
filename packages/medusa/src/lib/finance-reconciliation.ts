// Pure finance reconciliation checks: compares payment records, refunds,
// payout ledgers and applied clawback adjustments to surface drift for finance.
import { numVal } from "./business-models.ts"

export type ReconciliationIssue = {
  code: string
  severity: "error" | "warning"
  message: string
  order_id: string | null
  display_id: number | string | null
  payout_id: string | null
  vendor_id: string | null
  vendor_name: string | null
  refund_id: string | null
  expected: number | null
  actual: number | null
}

const PAID_PAYMENT_STATUSES = ["captured", "partially_refunded", "refunded"]
const SETTLED_LEDGER_STATUSES = ["settled", "reversed"]

const emptyIssue = (): Omit<ReconciliationIssue, "code" | "severity" | "message"> => ({
  order_id: null,
  display_id: null,
  payout_id: null,
  vendor_id: null,
  vendor_name: null,
  refund_id: null,
  expected: null,
  actual: null,
})

export function buildFinanceReconciliation(input: {
  orders?: any[]
  paymentRecords?: any[]
  refunds?: any[]
  payouts?: any[]
  ledgers?: any[]
  adjustments?: any[]
  webhookEvents?: any[]
  vendors?: any[]
}) {
  const orders = Array.isArray(input.orders) ? input.orders : []
  const paymentRecords = Array.isArray(input.paymentRecords) ? input.paymentRecords : []
  const refunds = Array.isArray(input.refunds) ? input.refunds : []
  const payouts = Array.isArray(input.payouts) ? input.payouts : []
  const ledgers = Array.isArray(input.ledgers) ? input.ledgers : []
  const adjustments = Array.isArray(input.adjustments) ? input.adjustments : []
  const webhookEvents = Array.isArray(input.webhookEvents) ? input.webhookEvents : []

  const orderById = new Map<string, any>(orders.map((order) => [order.id, order]))
  const vendorName = new Map<string, string>(
    (Array.isArray(input.vendors) ? input.vendors : []).map((v: any) => [v.id, v.company_name])
  )
  const recordsByOrder = new Map<string, any[]>()
  for (const row of paymentRecords) {
    const list = recordsByOrder.get(row.order_id) ?? []
    list.push(row)
    recordsByOrder.set(row.order_id, list)
  }
  const refundsByOrder = new Map<string, any[]>()
  for (const row of refunds) {
    const list = refundsByOrder.get(row.order_id) ?? []
    list.push(row)
    refundsByOrder.set(row.order_id, list)
  }
  const payoutById = new Map<string, any>(payouts.map((payout) => [payout.id, payout]))
  const ledgersByPayout = new Map<string, any[]>()
  for (const row of ledgers) {
    if (!row.payout_id) continue
    const list = ledgersByPayout.get(row.payout_id) ?? []
    list.push(row)
    ledgersByPayout.set(row.payout_id, list)
  }
  const appliedByPayout = new Map<string, any[]>()
  const tiedByPayout = new Map<string, any[]>()
  for (const row of adjustments) {
    if (row.applied_payout_id) {
      const applied = appliedByPayout.get(row.applied_payout_id) ?? []
      applied.push(row)
      appliedByPayout.set(row.applied_payout_id, applied)
    }
    if (row.payout_id) {
      const tied = tiedByPayout.get(row.payout_id) ?? []
      tied.push(row)
      tiedByPayout.set(row.payout_id, tied)
    }
  }

  const issues: ReconciliationIssue[] = []
  const push = (
    code: string,
    severity: ReconciliationIssue["severity"],
    message: string,
    extra: Partial<ReconciliationIssue> = {}
  ) => {
    issues.push({ ...emptyIssue(), code, severity, message, ...extra })
  }

  // Orders: captured payment amount and refund-status consistency.
  for (const order of orders) {
    const orderId = String(order.id)
    const orderTotal = numVal(order.total)
    const records = recordsByOrder.get(orderId) ?? []
    const paidRecords = records.filter((row) => PAID_PAYMENT_STATUSES.includes(String(row.status)))
    const capturedTotal = paidRecords.reduce((sum, row) => sum + numVal(row.amount), 0)
    if (capturedTotal > 0 && capturedTotal !== orderTotal) {
      push("payment_amount_mismatch", "error", "Captured payment total differs from the order total.", {
        order_id: orderId,
        display_id: order.display_id ?? null,
        expected: orderTotal,
        actual: capturedTotal,
      })
    }

    const orderRefunds = refundsByOrder.get(orderId) ?? []
    const processedTotal = orderRefunds
      .filter((row) => row.status === "processed")
      .reduce((sum, row) => sum + numVal(row.amount), 0)
    if (processedTotal > 0 && capturedTotal > 0 && processedTotal > capturedTotal) {
      push("refund_exceeds_captured", "error", "Processed refunds exceed the captured payment amount.", {
        order_id: orderId,
        display_id: order.display_id ?? null,
        expected: capturedTotal,
        actual: processedTotal,
      })
    }
    if (processedTotal > 0 && orderTotal > 0 && processedTotal > orderTotal) {
      push("refund_exceeds_order_total", "error", "Processed refunds exceed the order total.", {
        order_id: orderId,
        display_id: order.display_id ?? null,
        expected: orderTotal,
        actual: processedTotal,
      })
    }
    if (paidRecords.length > 0 && processedTotal > 0) {
      const target = [...paidRecords].sort(
        (a, b) =>
          new Date(b.captured_at ?? b.created_at ?? 0).getTime() -
          new Date(a.captured_at ?? a.created_at ?? 0).getTime()
      )[0]
      const expectedStatus =
        processedTotal >= numVal(target.amount) ? "refunded" : "partially_refunded"
      if (String(target.status) !== expectedStatus) {
        push(
          "payment_refund_status_mismatch",
          "warning",
          `Payment record status is "${target.status}" but processed refunds imply "${expectedStatus}".`,
          { order_id: orderId, display_id: order.display_id ?? null }
        )
      }
    }
  }

  // Refunds: provider references and orphaned orders.
  for (const refund of refunds) {
    if (!orderById.has(refund.order_id) && ["approved", "processing", "processed"].includes(String(refund.status))) {
      push("refund_missing_order", "warning", "Refund references an order that no longer exists.", {
        order_id: refund.order_id ?? null,
        refund_id: refund.id ?? null,
      })
    }
    if (
      refund.status === "processed" &&
      refund.provider &&
      refund.provider !== "manual" &&
      !String(refund.provider_refund_ref ?? "").trim()
    ) {
      push(
        "refund_missing_provider_ref",
        "warning",
        `Processed ${refund.provider} refund has no provider refund reference.`,
        {
          order_id: refund.order_id ?? null,
          display_id: orderById.get(refund.order_id)?.display_id ?? null,
          refund_id: refund.id ?? null,
        }
      )
    }
  }

  // Ledger rows must point at an existing payout and match its lifecycle.
  for (const row of ledgers) {
    const payout = row.payout_id ? payoutById.get(row.payout_id) : null
    if (row.payout_id && !payout) {
      push("ledger_missing_payout", "error", "Ledger row references a payout that does not exist.", {
        order_id: row.order_id ?? null,
        payout_id: row.payout_id,
        vendor_id: row.vendor_id ?? null,
        vendor_name: vendorName.get(row.vendor_id) ?? null,
        expected: numVal(row.net_amount),
        actual: null,
      })
    }
    if (!row.payout_id && row.status === "settled") {
      push("ledger_settled_without_payout", "warning", "Ledger row is settled but has no payout.", {
        order_id: row.order_id ?? null,
        vendor_id: row.vendor_id ?? null,
        vendor_name: vendorName.get(row.vendor_id) ?? null,
        expected: numVal(row.net_amount),
        actual: null,
      })
    }
    if (payout && payout.status === "completed" && !SETTLED_LEDGER_STATUSES.includes(String(row.status))) {
      push("payout_completed_ledger_not_settled", "warning", "Completed payout still has an unsettled ledger row.", {
        order_id: row.order_id ?? null,
        payout_id: payout.id,
        vendor_id: row.vendor_id ?? null,
        vendor_name: vendorName.get(row.vendor_id) ?? null,
      })
    }
    if (payout && payout.status !== "completed" && row.status === "settled") {
      push("ledger_settled_before_payout_completion", "warning", "Ledger row is settled but its payout is not completed.", {
        order_id: row.order_id ?? null,
        payout_id: payout.id,
        vendor_id: row.vendor_id ?? null,
        vendor_name: vendorName.get(row.vendor_id) ?? null,
      })
    }
  }

  // Payouts: stored totals must equal linked ledger rows plus clawbacks. A
  // refund after a payout reduces the ledger row and records a negative
  // adjustment tied to the original payout, so reconstruct historical gross
  // components only when no row was refunded, and net as current ledger net
  // minus tied clawbacks plus clawbacks applied to this payout.
  for (const payout of payouts) {
    const linked = ledgersByPayout.get(payout.id) ?? []
    const applied = appliedByPayout.get(payout.id) ?? []
    const tied = tiedByPayout.get(payout.id) ?? []
    const hasRefunds = linked.some((row) => row.refund_id) || tied.length > 0
    const expectedGross = linked.reduce((sum, row) => sum + numVal(row.sale_amount), 0)
    const expectedCommission = linked.reduce((sum, row) => sum + numVal(row.commission_amount), 0)
    const expectedTds = linked.reduce((sum, row) => sum + numVal(row.tds_amount), 0)
    const expectedNet =
      linked.reduce((sum, row) => sum + numVal(row.net_amount), 0) -
      tied.reduce((sum, row) => sum + numVal(row.amount), 0) +
      applied.reduce((sum, row) => sum + numVal(row.amount), 0)
    const actualGross = numVal(payout.gross_amount)
    const actualCommission = numVal(payout.commission_amount)
    const actualTds = numVal(payout.tds_amount)
    const actualNet = numVal(payout.net_amount)
    const base = {
      payout_id: payout.id,
      vendor_id: payout.vendor_id ?? null,
      vendor_name: vendorName.get(payout.vendor_id) ?? null,
    }
    if (!hasRefunds && expectedGross !== actualGross) {
      push("payout_gross_mismatch", "error", "Payout gross amount differs from its ledger rows.", {
        ...base,
        expected: expectedGross,
        actual: actualGross,
      })
    }
    if (!hasRefunds && expectedCommission !== actualCommission) {
      push("payout_commission_mismatch", "error", "Payout commission differs from its ledger rows.", {
        ...base,
        expected: expectedCommission,
        actual: actualCommission,
      })
    }
    if (!hasRefunds && expectedTds !== actualTds) {
      push("payout_tds_mismatch", "error", "Payout TDS differs from its ledger rows.", {
        ...base,
        expected: expectedTds,
        actual: actualTds,
      })
    }
    if (expectedNet !== actualNet) {
      push(
        "payout_net_mismatch",
        "error",
        "Payout net amount differs from ledger rows plus clawback adjustments.",
        { ...base, expected: expectedNet, actual: actualNet }
      )
    }
  }

  // Adjustments: applied ones must point at a payout; open ones await the next payout.
  const pendingAdjustments: any[] = []
  for (const row of adjustments) {
    if (row.applied_payout_id) {
      if (!payoutById.has(row.applied_payout_id)) {
        push("adjustment_missing_payout", "error", "Applied adjustment references a payout that does not exist.", {
          payout_id: row.applied_payout_id,
          vendor_id: row.vendor_id ?? null,
          vendor_name: vendorName.get(row.vendor_id) ?? null,
          order_id: row.order_id ?? null,
          refund_id: row.refund_id ?? null,
          expected: numVal(row.amount),
          actual: null,
        })
      }
      continue
    }
    pendingAdjustments.push({
      id: row.id,
      vendor_id: row.vendor_id,
      vendor_name: vendorName.get(row.vendor_id) ?? null,
      payout_id: row.payout_id ?? null,
      order_id: row.order_id ?? null,
      refund_id: row.refund_id ?? null,
      amount: numVal(row.amount),
      reason: row.reason,
      created_at: row.created_at ?? null,
    })
  }
  pendingAdjustments.sort(
    (a, b) => new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()
  )

  const unmatchedWebhooks = webhookEvents
    .filter((event) => event.status === "processed" && !event.payment_record_id)
    .slice(0, 50)
    .map((event) => ({
      id: event.id,
      provider: event.provider,
      event_id: event.event_id,
      type: event.type,
      created_at: event.created_at,
    }))

  const errors = issues.filter((issue) => issue.severity === "error").length
  const warnings = issues.filter((issue) => issue.severity === "warning").length
  issues.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "error" ? -1 : 1
    return a.code.localeCompare(b.code)
  })

  return {
    ok: issues.length === 0,
    summary: {
      orders: orders.length,
      payment_records: paymentRecords.length,
      captured_amount: paymentRecords
        .filter((row) => PAID_PAYMENT_STATUSES.includes(String(row.status)))
        .reduce((sum, row) => sum + numVal(row.amount), 0),
      refunds_processed_total: refunds
        .filter((row) => row.status === "processed")
        .reduce((sum, row) => sum + numVal(row.amount), 0),
      refunds_in_progress: refunds.filter((row) => row.status === "processing").length,
      payouts: payouts.length,
      pending_payouts: payouts.filter((row) => ["pending", "processing"].includes(String(row.status))).length,
      ledger_rows: ledgers.length,
      pending_adjustments_count: pendingAdjustments.length,
      pending_adjustments_total: pendingAdjustments.reduce((sum, row) => sum + row.amount, 0),
      issues: issues.length,
      errors,
      warnings,
      unmatched_webhooks: unmatchedWebhooks.length,
    },
    issues,
    pending_adjustments: pendingAdjustments,
    unmatched_webhooks: unmatchedWebhooks,
  }
}
