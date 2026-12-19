import test from "node:test"
import assert from "node:assert/strict"
import { buildFinanceReconciliation } from "./finance-reconciliation.ts"

const ORDERS = [{ id: "o1", display_id: 101, total: 100000 }]
const CAPTURED = [
  {
    id: "pr1",
    order_id: "o1",
    provider: "stripe",
    amount: 100000,
    status: "captured",
    captured_at: "2026-12-01T00:00:00Z",
  },
]
const PAYOUTS = [
  {
    id: "vp1",
    vendor_id: "v1",
    status: "completed",
    gross_amount: 100000,
    commission_amount: 12000,
    tds_amount: 1000,
    net_amount: 87000,
  },
]
const LEDGERS = [
  {
    id: "pl1",
    vendor_id: "v1",
    order_id: "o1",
    payout_id: "vp1",
    sale_amount: 100000,
    commission_amount: 12000,
    tds_amount: 1000,
    net_amount: 87000,
    status: "settled",
  },
]

const codes = (report: any) => report.issues.map((issue: any) => issue.code)

test("clean books produce no issues and zero pending adjustments", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: CAPTURED,
    payouts: PAYOUTS,
    ledgers: LEDGERS,
    vendors: [{ id: "v1", company_name: "Acme" }],
  })
  assert.equal(report.ok, true)
  assert.deepEqual(report.issues, [])
  assert.equal(report.summary.captured_amount, 100000)
  assert.equal(report.summary.payouts, 1)
  assert.equal(report.summary.pending_adjustments_count, 0)
})

test("payment total, refund status and provider reference drift are flagged", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: [{ ...CAPTURED[0], amount: 90000 }],
    refunds: [
      {
        id: "r1",
        order_id: "o1",
        status: "processed",
        provider: "stripe",
        provider_refund_ref: "",
        amount: 20000,
      },
      {
        id: "r2",
        order_id: "o_missing",
        status: "processed",
        provider: "manual",
        amount: 500,
      },
    ],
  })
  const found = codes(report)
  assert.ok(found.includes("payment_amount_mismatch"))
  assert.ok(found.includes("payment_refund_status_mismatch"))
  assert.ok(found.includes("refund_missing_provider_ref"))
  assert.ok(found.includes("refund_missing_order"))
  assert.equal(report.ok, false)
  const mismatch = report.issues.find((issue) => issue.code === "payment_amount_mismatch")!
  assert.equal(mismatch.expected, 100000)
  assert.equal(mismatch.actual, 90000)
  assert.equal(mismatch.display_id, 101)

  const drift = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: [{ ...CAPTURED[0], status: "refunded" }],
    refunds: [
      {
        id: "r1",
        order_id: "o1",
        status: "processed",
        provider: "stripe",
        provider_refund_ref: "re_1",
        amount: 20000,
      },
    ],
  })
  assert.deepEqual(codes(drift), ["payment_refund_status_mismatch"])
})

test("processed refunds exceeding captured payment or order total are errors", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: [{ ...CAPTURED[0], amount: 50000 }],
    refunds: [
      { id: "r1", order_id: "o1", status: "processed", provider: "manual", amount: 120000 },
    ],
  })
  const found = codes(report)
  assert.ok(found.includes("refund_exceeds_captured"))
  assert.ok(found.includes("refund_exceeds_order_total"))
  assert.equal(report.summary.errors >= 2, true)
})

test("refunds after a payout reconstruct net and carry clawbacks to the next payout", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: CAPTURED,
    payouts: [
      {
        id: "vp_old",
        vendor_id: "v1",
        status: "completed",
        gross_amount: 100000,
        commission_amount: 12000,
        tds_amount: 1000,
        net_amount: 87000,
      },
      {
        id: "vp_new",
        vendor_id: "v1",
        status: "pending",
        gross_amount: 50000,
        commission_amount: 6000,
        tds_amount: 500,
        net_amount: 41500,
      },
    ],
    ledgers: [
      {
        ...LEDGERS[0],
        id: "pl_old",
        payout_id: "vp_old",
        // Reduced by the 2,000 refund after payout.
        sale_amount: 97701,
        commission_amount: 11724,
        tds_amount: 977,
        net_amount: 85000,
        refund_id: "r1",
        status: "settled",
      },
      {
        ...LEDGERS[0],
        id: "pl_new",
        payout_id: "vp_new",
        sale_amount: 50000,
        commission_amount: 6000,
        tds_amount: 500,
        net_amount: 43500,
        status: "pending",
      },
    ],
    adjustments: [
      {
        id: "adj_applied",
        vendor_id: "v1",
        payout_id: "vp_old",
        applied_payout_id: "vp_new",
        amount: -2000,
        reason: "clawback",
      },
    ],
    vendors: [{ id: "v1", company_name: "Acme" }],
  })
  assert.deepEqual(report.issues, [], "historical payout net includes its tied clawback")
  assert.equal(report.ok, true)
  assert.equal(report.summary.pending_adjustments_count, 0)
})

test("unapplied claws remain pending, and a missing applied payout is an error", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: CAPTURED,
    payouts: [
      {
        id: "vp_old",
        vendor_id: "v1",
        status: "pending",
        gross_amount: 100000,
        commission_amount: 12000,
        tds_amount: 1000,
        net_amount: 87000,
      },
    ],
    ledgers: [
      {
        ...LEDGERS[0],
        payout_id: "vp_old",
        sale_amount: 97701,
        commission_amount: 11724,
        tds_amount: 977,
        net_amount: 85000,
        refund_id: "r1",
        status: "pending",
      },
    ],
    adjustments: [
      {
        id: "adj_open",
        vendor_id: "v1",
        payout_id: "vp_old",
        applied_payout_id: null,
        order_id: "o1",
        refund_id: "r9",
        amount: -2000,
        reason: "refund on paid line",
        created_at: "2026-12-02T00:00:00Z",
      },
      {
        id: "adj_missing",
        vendor_id: "v1",
        payout_id: null,
        applied_payout_id: "vp_missing",
        order_id: "o1",
        refund_id: "r10",
        amount: -500,
        reason: "refund on paid line",
      },
    ],
    vendors: [{ id: "v1", company_name: "Acme" }],
  })
  assert.ok(codes(report).includes("adjustment_missing_payout"))
  assert.equal(report.issues.length, 1, "vp_old net includes its pending clawback")
  assert.equal(report.summary.pending_adjustments_count, 1)
  assert.equal(report.summary.pending_adjustments_total, -2000)
  assert.equal(report.pending_adjustments[0].vendor_name, "Acme")
  assert.equal(report.pending_adjustments[0].amount, -2000)
})

test("payout mismatches, orphan ledgers and lifecycle drift are flagged", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: CAPTURED,
    payouts: [
      {
        ...PAYOUTS[0],
        gross_amount: 99000,
        commission_amount: 11000,
        tds_amount: 900,
        net_amount: 86000,
        status: "pending",
      },
    ],
    ledgers: [
      { ...LEDGERS[0], status: "settled" },
      { ...LEDGERS[0], id: "pl_orphan", payout_id: "vp_missing" },
      { ...LEDGERS[0], id: "pl_nopayout", payout_id: "", status: "settled" },
    ],
  })
  const found = codes(report)
  assert.ok(found.includes("payout_gross_mismatch"))
  assert.ok(found.includes("payout_commission_mismatch"))
  assert.ok(found.includes("payout_tds_mismatch"))
  assert.ok(found.includes("payout_net_mismatch"))
  assert.ok(found.includes("ledger_settled_before_payout_completion"))
  assert.ok(found.includes("ledger_missing_payout"))
  assert.ok(found.includes("ledger_settled_without_payout"))

  const completedUnsettled = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: CAPTURED,
    payouts: PAYOUTS,
    ledgers: [{ ...LEDGERS[0], status: "pending" }],
  })
  assert.deepEqual(codes(completedUnsettled), ["payout_completed_ledger_not_settled"])
})

test("unmatched processed webhooks are listed without failing the report", () => {
  const report = buildFinanceReconciliation({
    orders: ORDERS,
    paymentRecords: CAPTURED,
    webhookEvents: [
      { id: "e1", provider: "stripe", event_id: "evt_1", type: "payment_intent.succeeded", status: "processed", payment_record_id: null },
      { id: "e2", provider: "stripe", event_id: "evt_2", type: "refund.updated", status: "processed", payment_record_id: "pr1" },
      { id: "e3", provider: "stripe", event_id: "evt_3", type: "unknown", status: "ignored", payment_record_id: null },
      { id: "e4", provider: "stripe", event_id: "evt_4", type: "payment_intent.succeeded", status: "failed", payment_record_id: null },
    ],
  })
  assert.equal(report.ok, true)
  assert.equal(report.summary.unmatched_webhooks, 1)
  assert.equal(report.unmatched_webhooks[0].event_id, "evt_1")
})
