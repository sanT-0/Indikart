import test from "node:test"
import assert from "node:assert/strict"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  applyProcessedRefund,
  canPoTransition,
  fiscalYearLabel,
  formatPoNumber,
  isAwaitingStripePayment,
  isOrderPayableByStripe,
  isStripeCheckoutOrder,
  marketplaceSplit,
  merchantMargin,
  orderPayableProvider,
  parsePoSequence,
  paymentStatusAfterRefunds,
  queueOrderNotification,
  reduceLedgerRow,
  refundKindFor,
  refundRatio,
  selectRefundPaymentRecord,
  syncPaymentRefundStatus,
  validateModelChange,
} from "./business-models.ts"
import { parsePoDocument, parsePoItems, poTotals } from "./purchase-orders-rules.ts"

test("PO numbering resets each Indian fiscal year", () => {
  assert.equal(fiscalYearLabel(new Date("2026-04-01T00:00:00Z")), "2026-27")
  assert.equal(fiscalYearLabel(new Date("2027-03-31T00:00:00Z")), "2026-27")
  assert.equal(formatPoNumber(1, new Date("2026-06-01T00:00:00Z")), "PO/2026-27/000001")
  assert.equal(formatPoNumber(42, new Date("2026-06-01T00:00:00Z")), "PO/2026-27/000042")
  assert.equal(
    parsePoSequence(["PO/2025-26/0099", "PO/2026-27/0007", "PO/2026-27/0012"], new Date("2026-06-01T00:00:00Z")),
    12
  )
})

test("business model change requires a real switch and a reason when locked", () => {
  assert.equal(validateModelChange({ currentModel: "marketplace", locked: false, newModel: "merchant_exporter" }).ok, true)
  assert.equal(validateModelChange({ currentModel: "marketplace", locked: false, newModel: "marketplace" }).ok, false)
  assert.equal(validateModelChange({ currentModel: "marketplace", locked: false, newModel: "bogus" }).ok, false)
  assert.equal(validateModelChange({ currentModel: "marketplace", locked: true, newModel: "merchant_exporter" }).ok, false)
  assert.equal(
    validateModelChange({ currentModel: "marketplace", locked: true, newModel: "merchant_exporter", reason: "Ops fix" }).ok,
    true
  )
})

test("merchant margin subtracts supplier cost, expenses and refunds", () => {
  const margin = merchantMargin({
    revenue: 100000,
    supplierCost: 60000,
    shippingExpense: 5000,
    handlingExpense: 2000,
    otherExpenses: 1000,
    refunds: 10000,
  })
  assert.equal(margin.gross_margin, 22000)
  assert.equal(margin.margin_pct, 22)
  assert.equal(merchantMargin({ revenue: 0, supplierCost: 0, shippingExpense: 0, handlingExpense: 0, otherExpenses: 0, refunds: 0 }).margin_pct, 0)
})

test("marketplace split computes commission, 1% TDS and net", () => {
  assert.deepEqual(marketplaceSplit(100000, 12), { sale: 100000, commission: 12000, tds: 1000, net: 87000 })
  assert.deepEqual(marketplaceSplit(999, 10), { sale: 999, commission: 100, tds: 10, net: 889 })
})

test("refund kind, ratio and ledger reduction behave at edges", () => {
  assert.equal(refundKindFor(5000, 10000), "partial")
  assert.equal(refundKindFor(5000, 10000, 5000), "full")
  assert.equal(refundRatio({ refundAmount: 2500, remainingTotal: 10000 }), 0.25)
  assert.equal(refundRatio({ refundAmount: 99999, remainingTotal: 10000 }), 1)
  assert.equal(refundRatio({ refundAmount: 0, remainingTotal: 0 }), 1)
  assert.equal(refundRatio({ refundAmount: 100, remainingTotal: 1000, refundedQty: 2, remainingQty: 10 }), 0.2)
  const reduced = reduceLedgerRow(
    { sale_amount: 10000, commission_amount: 1200, tds_amount: 100, net_amount: 8700 },
    0.25
  )
  assert.deepEqual(reduced, { sale_amount: 7500, commission_amount: 900, tds_amount: 75, net_amount: 6525, reversed: false })
  const full = reduceLedgerRow(
    { sale_amount: 10000, commission_amount: 1200, tds_amount: 100, net_amount: 8700 },
    1
  )
  assert.equal(full.reversed, true)
  assert.equal(full.net_amount, 0)
})

test("supplier PO transitions differ for admin and supplier", () => {
  assert.equal(canPoTransition("draft", "sent"), true)
  assert.equal(canPoTransition("draft", "sent", "supplier"), false)
  assert.equal(canPoTransition("sent", "confirmed", "supplier"), true)
  assert.equal(canPoTransition("sent", "rejected", "supplier"), true)
  assert.equal(canPoTransition("confirmed", "ready", "supplier"), true)
  assert.equal(canPoTransition("ready", "dispatched", "supplier"), true)
  assert.equal(canPoTransition("dispatched", "received", "supplier"), false)
  assert.equal(canPoTransition("received", "cancelled"), false)
})

test("purchase order items and totals validate", () => {
  const parsed = parsePoItems([
    { description: "Saffron 1kg", quantity: 10, unit_cost: 85000 },
    { description: "Packaging", quantity: 2, unit_cost: 5000, unit_code: "box" },
  ])
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  assert.deepEqual(poTotals(parsed.items, 15000, 3000), {
    subtotal: 860000,
    shipping_cost: 15000,
    tax_total: 3000,
    total: 878000,
  })
  assert.equal(parsePoItems([]).ok, false)
  assert.equal(parsePoItems([{ description: "x", quantity: 0, unit_cost: 10 }]).ok, false)
  assert.equal(parsePoItems([{ description: "", quantity: 1, unit_cost: 10 }]).ok, false)
  assert.equal(parsePoItems([{ description: "x", quantity: 1, unit_cost: 1.5 }]).ok, false)
})

test("purchase order document parser enforces type and base64", () => {
  const ok = parsePoDocument(
    {
      kind: "invoice",
      original_name: "supplier-invoice.pdf",
      mime_type: "application/pdf",
      content_base64: Buffer.from("hello").toString("base64"),
    },
    ["invoice", "other"]
  )
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.row.size_bytes, 5)
    assert.equal(Buffer.from(ok.row.content_base64, "base64").toString(), "hello")
  }
  assert.equal(parsePoDocument({ kind: "invoice", original_name: "x", mime_type: "application/x-msdownload", content_base64: "aGVsbG8=" }, ["invoice"]).ok, false)
  assert.equal(parsePoDocument({ kind: "invoice", original_name: "x", mime_type: "application/pdf", content_base64: "!!!" }, ["invoice"]).ok, false)
  assert.equal(parsePoDocument({ kind: "quote", original_name: "x", mime_type: "application/pdf", content_base64: "aGVsbG8=" }, ["invoice"]).ok, false)
})

// In-memory scope for the refund service: no Medusa/Postgres needed.
function mockRefundScope(input: {
  orderTotal: number
  ledger: Record<string, any>[]
  refunds: Record<string, any>[]
  refundItems?: Record<string, any>[]
  otherItems?: Record<string, any>[]
  orderItems?: Record<string, any>[]
}) {
  const updates: Record<string, any>[] = []
  const adjustments: Record<string, any>[] = []
  const scope = {
    resolve(key: string) {
      if (key === "order_extension") {
        return {
          listOrderRefundItems: async (filter: any) =>
            filter?.refund_id && typeof filter.refund_id === "object" ? input.otherItems ?? [] : input.refundItems ?? [],
          listOrderRefunds: async () => input.refunds,
          listOrderFinances: async () => [{ grand_total: input.orderTotal }],
        }
      }
      if (key === "payout") {
        return {
          listPayoutLedgers: async () => input.ledger,
          updatePayoutLedgers: async (data: any) => updates.push(data),
          createSettlementAdjustments: async (data: any) => adjustments.push(data),
        }
      }
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async () => ({
            data: [{ id: "o1", total: input.orderTotal, items: input.orderItems ?? [] }],
          }),
        }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  }
  return { scope, updates, adjustments }
}

const ledgerRow = (payoutId: string | null, lineItemId = "li1") => ({
  id: `ledger-${lineItemId}`,
  order_id: "o1",
  vendor_id: "v1",
  line_item_id: lineItemId,
  payout_id: payoutId,
  status: "pending",
  sale_amount: 100000,
  commission_amount: 12000,
  tds_amount: 1000,
  net_amount: 87000,
})

test("processed refund reduces unsettled ledger amounts, not just status", async () => {
  const refund = { id: "r1", order_id: "o1", amount: 50000, status: "processed", business_model: "marketplace" }
  const { scope, updates, adjustments } = mockRefundScope({
    orderTotal: 100000,
    ledger: [ledgerRow(null)],
    refunds: [refund],
  })
  const result = await applyProcessedRefund(scope, refund, "u1")
  assert.deepEqual(result, { reversed_ledgers: 0, adjustments: 0 })
  assert.equal(updates.length, 1)
  assert.equal(updates[0].sale_amount, 50000)
  assert.equal(updates[0].commission_amount, 6000)
  assert.equal(updates[0].tds_amount, 500)
  assert.equal(updates[0].net_amount, 43500)
  assert.equal(updates[0].raw_net_amount.value, "43500")
  assert.equal(updates[0].status, "pending")
  assert.equal(updates[0].refund_id, "r1")
  assert.equal(adjustments.length, 0)
})

test("full refund reverses a settled ledger row and claws back the payout", async () => {
  const refund = { id: "r1", order_id: "o1", amount: 100000, status: "processed", business_model: "marketplace" }
  const { scope, updates, adjustments } = mockRefundScope({
    orderTotal: 100000,
    ledger: [ledgerRow("vp1")],
    refunds: [refund],
  })
  const result = await applyProcessedRefund(scope, refund, "u1")
  assert.deepEqual(result, { reversed_ledgers: 1, adjustments: 1 })
  assert.equal(updates[0].status, "reversed")
  assert.equal(updates[0].net_amount, 0)
  assert.equal(adjustments[0].amount, -87000)
  assert.equal(adjustments[0].payout_id, "vp1")
  assert.equal(adjustments[0].refund_id, "r1")
})

test("line-item refunds only reduce the refunded line", async () => {
  const refund = { id: "r1", order_id: "o1", amount: 50000, status: "processed", business_model: "marketplace" }
  const { scope, updates } = mockRefundScope({
    orderTotal: 150000,
    ledger: [ledgerRow(null, "li1"), ledgerRow(null, "li2")],
    refunds: [refund],
    refundItems: [{ order_line_item_id: "li1", quantity: 5, amount: 50000 }],
    orderItems: [
      { id: "li1", quantity: 10 },
      { id: "li2", quantity: 5 },
    ],
  })
  await applyProcessedRefund(scope, refund, "u1")
  assert.equal(updates.length, 1)
  assert.equal(updates[0].id, "ledger-li1")
  assert.equal(updates[0].net_amount, 43500)
})

test("payment status accumulates refunds and never downgrades refunded", () => {
  assert.equal(paymentStatusAfterRefunds(1000, 500), "partially_refunded")
  assert.equal(paymentStatusAfterRefunds(1000, 1000), "refunded")
  assert.equal(paymentStatusAfterRefunds(1000, 1200), "refunded")
  assert.equal(paymentStatusAfterRefunds(1000, 100, "refunded"), "refunded")
})

test("refund record selection prefers captured payments over newer pending rows", () => {
  const captured = {
    id: "pr_captured",
    provider: "stripe",
    status: "captured",
    created_at: "2026-12-17T10:00:00.000Z",
  }
  const newerPending = {
    id: "pr_pending",
    provider: "manual",
    status: "pending",
    created_at: "2026-12-18T10:00:00.000Z",
  }
  assert.deepEqual(selectRefundPaymentRecord([newerPending, captured]), {
    record: captured,
    blocked: false,
  })
  assert.deepEqual(selectRefundPaymentRecord([newerPending]), {
    record: newerPending,
    blocked: false,
  })
  const stripePending = { id: "pr_s", provider: "stripe", status: "requires_payment" }
  assert.deepEqual(selectRefundPaymentRecord([stripePending]), { record: null, blocked: true })
  const manualPending = { id: "pr_m", provider: "manual", status: "pending" }
  assert.deepEqual(selectRefundPaymentRecord([stripePending, manualPending]), {
    record: null,
    blocked: true,
  })
  assert.deepEqual(selectRefundPaymentRecord([manualPending]), {
    record: manualPending,
    blocked: false,
  })
  assert.deepEqual(selectRefundPaymentRecord([]), { record: null, blocked: false })
})

test("stripe checkout markers defer vendor work until capture", async () => {
  assert.equal(isStripeCheckoutOrder({ payment_method: "STRIPE" }), true)
  assert.equal(isStripeCheckoutOrder({ payment_method: "manual" }), false)
  assert.equal(isOrderPayableByStripe({ payment_method: "stripe" }, []), true)
  assert.equal(
    isOrderPayableByStripe({ payment_method: "stripe" }, [{ status: "captured" }]),
    false
  )
  assert.equal(
    isOrderPayableByStripe({}, [{ provider: "stripe", status: "requires_payment" }]),
    true
  )
  assert.equal(isOrderPayableByStripe({ payment_method: "manual" }, []), false)

  const scopeFor = (records: any[], metadata?: any) => ({
    resolve(key: string) {
      if (key === "order_extension") return { listPaymentRecords: async () => records }
      if (key === ContainerRegistrationKeys.QUERY) {
        return { graph: async () => ({ data: metadata ? [{ id: "o1", metadata }] : [] }) }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  })
  assert.equal(
    await isAwaitingStripePayment(scopeFor([], { payment_method: "stripe" }), "o1"),
    true
  )
  assert.equal(
    await isAwaitingStripePayment(scopeFor([{ provider: "manual", status: "pending" }]), "o1", {
      payment_method: "stripe",
    }),
    true
  )
  assert.equal(
    await isAwaitingStripePayment(scopeFor([{ provider: "stripe", status: "captured" }]), "o1", {
      payment_method: "stripe",
    }),
    false
  )
  assert.equal(
    await isAwaitingStripePayment(scopeFor([], { payment_method: "manual" }), "o1"),
    false
  )
})

test("syncPaymentRefundStatus updates the captured record from processed refunds", async () => {
  const records = [
    { id: "pr_failed", order_id: "o1", status: "failed", amount: { value: "100000" }, created_at: "2026-12-01" },
    { id: "pr_paid", order_id: "o1", status: "captured", amount: { value: "100000" }, captured_at: "2026-12-02", created_at: "2026-12-01" },
  ]
  const refunds = [
    { id: "r1", order_id: "o1", status: "processed", amount: { value: "20000" } },
    { id: "r2", order_id: "o1", status: "processing", amount: { value: "30000" } },
  ]
  const updates: any[] = []
  const scope = {
    resolve(key: string) {
      if (key !== "order_extension") throw new Error(`Unexpected service ${key}`)
      return {
        listPaymentRecords: async (filter: any) =>
          records.filter((record) => !filter?.order_id || record.order_id === filter.order_id),
        listOrderRefunds: async (filter: any) =>
          refunds.filter((refund) => !filter?.order_id || refund.order_id === filter.order_id),
        updatePaymentRecords: async (data: any) => {
          updates.push(data)
          const row = records.find((record) => record.id === data.id)
          if (row) Object.assign(row, data)
          return row
        },
      }
    },
  }

  assert.equal(await syncPaymentRefundStatus(scope, "o1"), "partially_refunded")
  assert.deepEqual(updates.map((u) => [u.id, u.status]), [["pr_paid", "partially_refunded"]])

  refunds.push({ id: "r3", order_id: "o1", status: "processed", amount: { value: "80000" } })
  assert.equal(await syncPaymentRefundStatus(scope, "o1"), "refunded")
  assert.equal(updates.length, 2)
  assert.equal(updates[1].status, "refunded")

  // No captured record for the order -> no write.
  assert.equal(await syncPaymentRefundStatus(scope, "o_empty"), null)
})

test("razorpay checkout markers defer confirmation and expose the payable provider", async () => {
  assert.equal(isOrderPayableByStripe({ payment_method: "razorpay" }, []), false)
  assert.equal(orderPayableProvider({ payment_method: "razorpay" }, []), "razorpay")
  assert.equal(
    orderPayableProvider({ payment_method: "razorpay" }, [
      { provider: "razorpay", status: "captured" },
    ]),
    null
  )
  assert.equal(
    orderPayableProvider({}, [{ provider: "razorpay", status: "requires_payment" }]),
    "razorpay"
  )
  assert.equal(orderPayableProvider({ payment_method: "manual" }, []), null)

  const scopeFor = (records: any[]) => ({
    resolve(key: string) {
      if (key === "order_extension") return { listPaymentRecords: async () => records }
      throw new Error(`Unexpected service ${key}`)
    },
  })
  assert.equal(
    await isAwaitingStripePayment(scopeFor([]), "o1", { payment_method: "razorpay" }),
    true
  )
  assert.equal(
    await isAwaitingStripePayment(
      scopeFor([{ provider: "razorpay", status: "requires_payment" }]),
      "o1",
      {}
    ),
    true
  )
  assert.equal(
    await isAwaitingStripePayment(
      scopeFor([{ provider: "razorpay", status: "captured" }]),
      "o1",
      { payment_method: "razorpay" }
    ),
    false
  )
})

test("outbox queues lowercase emails and dedupes existing queued rows", async () => {
  const created: any[] = []
  const scope = {
    resolve(key: string) {
      assert.equal(key, "rfq")
      return {
        listNotificationOutboxes: async () => [],
        createNotificationOutboxes: async (row: any) => {
          created.push(row)
          return row
        },
      }
    },
  }
  await queueOrderNotification(scope, {
    template: "order.confirmed",
    recipient_type: "buyer",
    recipient_email: " Buyer@Example.COM ",
    subject: "Order confirmed",
    entity_type: "order",
    entity_id: "o1",
  })
  assert.equal(created.length, 1)
  assert.equal(created[0].recipient_email, "buyer@example.com")

  const dedupedScope = {
    resolve(key: string) {
      if (key !== "rfq") throw new Error("Unexpected")
      return {
        listNotificationOutboxes: async () => [{ status: "queued" }],
        createNotificationOutboxes: async () => {
          throw new Error("must not create duplicate")
        },
      }
    },
  }
  await queueOrderNotification(dedupedScope, {
    template: "order.confirmed",
    recipient_type: "buyer",
    recipient_email: "Buyer@Example.COM",
    subject: "Order confirmed",
    entity_type: "order",
    entity_id: "o1",
  })
})
