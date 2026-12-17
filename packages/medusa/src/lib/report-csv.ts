// CSV export for the finance reports (Phase 8). Pure module; no framework
// imports. Amounts are emitted in rupees (minor units / 100) with two
// decimals, which is what finance reads.

export type CsvRow = Record<string, unknown>

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ""
  const text = String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function toCsv(columns: { key: string; header: string }[], rows: CsvRow[]): string {
  const lines = [columns.map((c) => csvCell(c.header)).join(",")]
  for (const row of rows) {
    lines.push(columns.map((c) => csvCell(row[c.key])).join(","))
  }
  // BOM so Excel opens UTF-8 (vendor names are often Devanagari/Tamil).
  return "\uFEFF" + lines.join("\r\n") + "\r\n"
}

export const rupees = (paise: unknown): string => {
  const n =
    typeof paise === "number"
      ? paise
      : paise && typeof paise === "object" && "value" in (paise as any)
        ? Number((paise as any).value)
        : Number(paise ?? 0)
  return (Math.round(Number.isFinite(n) ? n : 0) / 100).toFixed(2)
}

export const REPORT_CSV_DATASETS = ["summary", "ledger", "adjustments", "payouts", "merchant_orders"] as const
export type ReportCsvDataset = (typeof REPORT_CSV_DATASETS)[number]

export function isReportCsvDataset(value: string): value is ReportCsvDataset {
  return (REPORT_CSV_DATASETS as readonly string[]).includes(value)
}

// Dataset builders receive the report data the admin reports route already
// loaded (no second query pass) and return CSV text.

export function summaryCsv(input: {
  generatedAt: string
  models: { marketplace: number; merchant_exporter: number; unassigned: number }
  marketplace: Record<string, unknown>
  merchant: Record<string, unknown>
}): string {
  const rows: CsvRow[] = [
    { metric: "generated_at", value: input.generatedAt },
    { metric: "orders_marketplace", value: input.models.marketplace },
    { metric: "orders_merchant_exporter", value: input.models.merchant_exporter },
    { metric: "orders_unassigned_model", value: input.models.unassigned },
    { metric: "marketplace_sales_inr", value: rupees(input.marketplace.sales_amount) },
    { metric: "marketplace_commission_inr", value: rupees(input.marketplace.commission_total) },
    { metric: "marketplace_tds_inr", value: rupees(input.marketplace.tds_total) },
    { metric: "marketplace_ledger_net_inr", value: rupees(input.marketplace.ledger_net_total) },
    { metric: "marketplace_settlement_adjustments_inr", value: rupees(input.marketplace.settlement_adjustments) },
    { metric: "marketplace_adjusted_net_payable_inr", value: rupees(input.marketplace.adjusted_net_payable) },
    { metric: "marketplace_refunds_processed_inr", value: rupees(input.marketplace.refunds_processed_total) },
    { metric: "merchant_revenue_inr", value: rupees(input.merchant.revenue) },
    { metric: "merchant_supplier_cost_inr", value: rupees(input.merchant.supplier_cost) },
    { metric: "merchant_shipping_expense_inr", value: rupees(input.merchant.shipping_expense) },
    { metric: "merchant_handling_expense_inr", value: rupees(input.merchant.handling_expense) },
    { metric: "merchant_other_expenses_inr", value: rupees(input.merchant.other_expenses) },
    { metric: "merchant_refunds_inr", value: rupees(input.merchant.refunds) },
    { metric: "merchant_gross_margin_inr", value: rupees(input.merchant.gross_margin) },
    { metric: "merchant_margin_pct", value: String(Math.round(Number(input.merchant.margin_pct ?? 0) * 10000) / 100) },
    { metric: "merchant_refunds_processed_inr", value: rupees(input.merchant.refunds_processed_total) },
    { metric: "merchant_purchase_orders_total_inr", value: rupees(input.merchant.purchase_orders_total) },
  ]
  return toCsv(
    [
      { key: "metric", header: "Metric" },
      { key: "value", header: "Value" },
    ],
    rows
  )
}

export function ledgerCsv(rows: CsvRow[]): string {
  return toCsv(
    [
      { key: "id", header: "Ledger ID" },
      { key: "display_id", header: "Order #" },
      { key: "vendor_name", header: "Vendor" },
      { key: "sale_inr", header: "Sale (INR)" },
      { key: "commission_inr", header: "Commission (INR)" },
      { key: "tds_inr", header: "TDS (INR)" },
      { key: "net_inr", header: "Net (INR)" },
      { key: "payout_id", header: "Payout ID" },
      { key: "status", header: "Status" },
      { key: "business_model", header: "Business model" },
      { key: "currency_code", header: "Currency" },
      { key: "created_at", header: "Created" },
    ],
    rows.map((row) => ({
      ...row,
      sale_inr: rupees(row.sale_amount),
      commission_inr: rupees(row.commission_amount),
      tds_inr: rupees(row.tds_amount),
      net_inr: rupees(row.net_amount),
    }))
  )
}

export function adjustmentsCsv(rows: CsvRow[]): string {
  return toCsv(
    [
      { key: "id", header: "Adjustment ID" },
      { key: "vendor_name", header: "Vendor" },
      { key: "payout_id", header: "Payout ID" },
      { key: "order_id", header: "Order ID" },
      { key: "refund_id", header: "Refund ID" },
      { key: "amount_inr", header: "Amount (INR)" },
      { key: "reason", header: "Reason" },
      { key: "created_at", header: "Created" },
    ],
    rows.map((row) => ({ ...row, amount_inr: rupees(row.amount) }))
  )
}

export function payoutsCsv(rows: CsvRow[]): string {
  return toCsv(
    [
      { key: "id", header: "Payout ID" },
      { key: "vendor_name", header: "Vendor" },
      { key: "status", header: "Status" },
      { key: "gross_inr", header: "Gross (INR)" },
      { key: "commission_inr", header: "Commission (INR)" },
      { key: "tds_inr", header: "TDS (INR)" },
      { key: "shipping_deduction_inr", header: "Shipping deduction (INR)" },
      { key: "gateway_fee_inr", header: "Gateway fee (INR)" },
      { key: "net_inr", header: "Net (INR)" },
      { key: "period_start", header: "Period start" },
      { key: "period_end", header: "Period end" },
      { key: "processed_at", header: "Processed" },
      { key: "completed_at", header: "Completed" },
      { key: "razorpayx_payout_id", header: "RazorpayX payout ID" },
      { key: "failure_reason", header: "Failure reason" },
    ],
    rows.map((row) => ({
      ...row,
      gross_inr: rupees(row.gross_amount),
      commission_inr: rupees(row.commission_amount),
      tds_inr: rupees(row.tds_amount),
      shipping_deduction_inr: rupees(row.shipping_deduction),
      gateway_fee_inr: rupees(row.gateway_fee_deduction),
      net_inr: rupees(row.net_amount),
    }))
  )
}

export function merchantOrdersCsv(rows: CsvRow[]): string {
  return toCsv(
    [
      { key: "display_id", header: "Order #" },
      { key: "order_id", header: "Order ID" },
      { key: "email", header: "Buyer email" },
      { key: "currency_code", header: "Currency" },
      { key: "revenue_inr", header: "Revenue (INR)" },
      { key: "supplier_cost_inr", header: "Supplier cost (INR)" },
      { key: "shipping_expense_inr", header: "Shipping (INR)" },
      { key: "handling_expense_inr", header: "Handling (INR)" },
      { key: "other_expenses_inr", header: "Other expenses (INR)" },
      { key: "refunds_inr", header: "Refunds (INR)" },
      { key: "adjustments_inr", header: "Adjustments (INR)" },
      { key: "gross_margin_inr", header: "Gross margin (INR)" },
      { key: "margin_pct", header: "Margin %" },
      { key: "computed_at", header: "Computed" },
    ],
    rows.map((row) => ({
      ...row,
      revenue_inr: rupees(row.revenue),
      supplier_cost_inr: rupees(row.supplier_cost),
      shipping_expense_inr: rupees(row.shipping_expense),
      handling_expense_inr: rupees(row.handling_expense),
      other_expenses_inr: rupees(row.other_expenses),
      refunds_inr: rupees(row.refunds),
      adjustments_inr: rupees(row.adjustments),
      gross_margin_inr: rupees(row.gross_margin),
    }))
  )
}
