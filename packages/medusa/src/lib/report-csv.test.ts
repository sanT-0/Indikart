import assert from "node:assert/strict"
import test from "node:test"
import {
  adjustmentsCsv,
  csvCell,
  isReportCsvDataset,
  ledgerCsv,
  merchantOrdersCsv,
  payoutsCsv,
  rupees,
  summaryCsv,
  toCsv,
} from "./report-csv.ts"

test("csvCell quotes and escapes correctly", () => {
  assert.equal(csvCell("plain"), "plain")
  assert.equal(csvCell(null), "")
  assert.equal(csvCell(undefined), "")
  assert.equal(csvCell(42), "42")
  assert.equal(csvCell("has,comma"), '"has,comma"')
  assert.equal(csvCell('has"quote'), '"has""quote"')
  assert.equal(csvCell("has\nnewline"), '"has\nnewline"')
})

test("rupees converts minor units with two decimals", () => {
  assert.equal(rupees(259900), "2599.00")
  assert.equal(rupees(5), "0.05")
  assert.equal(rupees(0), "0.00")
  assert.equal(rupees(null), "0.00")
  assert.equal(rupees({ value: "12345", precision: 20 }), "123.45")
  assert.equal(rupees("not a number"), "0.00")
})

test("toCsv emits BOM, CRLF and headers", () => {
  const csv = toCsv([{ key: "a", header: "A" }], [{ a: "1" }, { a: "2" }])
  assert.ok(csv.startsWith("\uFEFF"))
  assert.equal(csv, "\uFEFFA\r\n1\r\n2\r\n")
})

test("ledgerCsv maps paise to rupee columns", () => {
  const csv = ledgerCsv([
    {
      id: "pledger_1",
      display_id: 7,
      vendor_name: "Pampore Groves",
      sale_amount: 259900,
      commission_amount: 25990,
      tds_amount: 2599,
      net_amount: 231311,
      payout_id: null,
      status: "settled",
      business_model: "marketplace",
      currency_code: "inr",
      created_at: "2026-12-17T00:00:00Z",
    },
  ])
  assert.match(csv, /Sale \(INR\)/)
  assert.match(csv, /2599\.00/)
  assert.match(csv, /Pampore Groves/)
  assert.match(csv, /settled/)
})

test("adjustments and payouts CSVs render amounts", () => {
  const adj = adjustmentsCsv([
    { id: "adj_1", vendor_name: "V1", payout_id: null, order_id: "o1", refund_id: "r1", amount: -217500, reason: "Refund clawback", created_at: "2026-12-17" },
  ])
  assert.match(adj, /-2175\.00/)
  const pays = payoutsCsv([
    { id: "vpayout_1", vendor_name: "V1", status: "pending", gross_amount: 499800, commission_amount: 59976, tds_amount: 4998, shipping_deduction: 0, gateway_fee_deduction: 0, net_amount: 434826, period_start: "2026-12-01", period_end: "2026-12-15", processed_at: null, completed_at: null, razorpayx_payout_id: null, failure_reason: null },
  ])
  assert.match(pays, /4998\.00/)
  assert.match(pays, /4348\.26/)
})

test("merchantOrdersCsv includes margin percent", () => {
  const csv = merchantOrdersCsv([
    { order_id: "o10", display_id: 10, email: "b@t.com", currency_code: "inr", revenue: 39422700, supplier_cost: 2501000, shipping_expense: 0, handling_expense: 0, other_expenses: 0, refunds: 100000, adjustments: 0, gross_margin: 1348425, margin_pct: 0.341, computed_at: "2026-12-17" },
  ])
  assert.match(csv, /Margin %/)
  assert.match(csv, /0\.341/)
  assert.match(csv, /394227\.00/)
})

test("summaryCsv flattens key totals", () => {
  const csv = summaryCsv({
    generatedAt: "2026-12-17T00:00:00Z",
    models: { marketplace: 3, merchant_exporter: 1, unassigned: 0 },
    marketplace: { sales_amount: 100000, commission_total: 10000, tds_total: 1000, ledger_net_total: 89000, settlement_adjustments: -5000, adjusted_net_payable: 84000, refunds_processed_total: 2000 },
    merchant: { revenue: 50000, supplier_cost: 30000, shipping_expense: 0, handling_expense: 0, other_expenses: 0, refunds: 0, gross_margin: 20000, margin_pct: 0.4, refunds_processed_total: 0, purchase_orders_total: 30000 },
  })
  assert.match(csv, /marketplace_commission_inr,100\.00/)
  assert.match(csv, /merchant_margin_pct,40/)
  assert.match(csv, /orders_marketplace,3/)
})

test("dataset guard accepts the five datasets only", () => {
  assert.ok(isReportCsvDataset("summary"))
  assert.ok(isReportCsvDataset("ledger"))
  assert.ok(isReportCsvDataset("adjustments"))
  assert.ok(isReportCsvDataset("payouts"))
  assert.ok(isReportCsvDataset("merchant_orders"))
  assert.equal(isReportCsvDataset("secrets"), false)
})
