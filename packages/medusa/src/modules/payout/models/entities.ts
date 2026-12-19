import { model } from "@medusajs/utils"

const PAYOUT_STATUSES = ["pending", "processing", "completed", "failed", "cancelled"]
const RECONCILIATION_STATUSES = ["pending", "matched", "discrepancy", "resolved"]

export const VendorPayout = model.define("vendor_payout", {
  id: model.id({ prefix: "vpayout" }).primaryKey(),
  vendor_id: model.text(),
  gross_amount: model.bigNumber(),
  commission_amount: model.bigNumber().default(0),
  tds_amount: model.bigNumber().default(0),
  shipping_deduction: model.bigNumber().default(0),
  gateway_fee_deduction: model.bigNumber().default(0),
  net_amount: model.bigNumber(),
  period_start: model.dateTime(),
  period_end: model.dateTime(),
  status: model.enum(PAYOUT_STATUSES).default("pending"),
  razorpayx_payout_id: model.text().nullable(),
  razorpayx_fund_account_id: model.text().nullable(),
  failure_reason: model.text().nullable(),
  processed_at: model.dateTime().nullable(),
  completed_at: model.dateTime().nullable(),
})

export const PayoutLedger = model.define("payout_ledger", {
  id: model.id({ prefix: "pledger" }).primaryKey(),
  vendor_id: model.text(),
  order_id: model.text(),
  line_item_id: model.text(),
  sale_amount: model.bigNumber(),
  commission_amount: model.bigNumber(),
  tds_amount: model.bigNumber().default(0),
  shipping_deduction: model.bigNumber().default(0),
  gateway_fee_deduction: model.bigNumber().default(0),
  net_amount: model.bigNumber(),
  payout_id: model.text(),
  status: model.text().default("pending"),
  currency_code: model.text().default("inr"),
  business_model: model.text().default("marketplace"),
  refund_id: model.text().nullable(),
})

export const TDSRecord = model.define("tds_record", {
  id: model.id({ prefix: "tds" }).primaryKey(),
  vendor_id: model.text(),
  payout_id: model.text(),
  financial_year: model.text(),
  quarter: model.number(),
  gross_amount: model.bigNumber(),
  tds_rate: model.number().default(10),
  tds_amount: model.bigNumber(),
  challan_number: model.text().nullable(),
  challan_date: model.dateTime().nullable(),
  certificate_number: model.text().nullable(),
  certificate_date: model.dateTime().nullable(),
  deposited: model.boolean().default(false),
  deposited_at: model.dateTime().nullable(),
})

export const Reconciliation = model.define("reconciliation", {
  id: model.id({ prefix: "recon" }).primaryKey(),
  vendor_id: model.text(),
  period_start: model.dateTime(),
  period_end: model.dateTime(),
  expected_amount: model.bigNumber(),
  actual_amount: model.bigNumber(),
  discrepancy: model.bigNumber().default(0),
  status: model.enum(RECONCILIATION_STATUSES).default("pending"),
  discrepancies: model.json().nullable(),
  resolved_at: model.dateTime().nullable(),
  resolved_by: model.text().nullable(),
})

export const SettlementAdjustment = model.define("settlement_adjustment", {
  id: model.id({ prefix: "sadj" }).primaryKey(),
  vendor_id: model.text(),
  payout_id: model.text().nullable(),
  applied_payout_id: model.text().nullable(),
  order_id: model.text().nullable(),
  refund_id: model.text().nullable(),
  amount: model.bigNumber(),
  reason: model.text(),
  created_by: model.text().nullable(),
})
