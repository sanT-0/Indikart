import { model } from "@medusajs/utils"

const KYC_STATUSES = ["pending", "verified", "rejected", "expired"]
const PAYOUT_SCHEDULES = ["weekly", "biweekly", "monthly"]
const FULFILLMENT_TYPES = ["own_inventory", "dropship", "marketplace"]
const PAYOUT_STATUSES = ["pending", "processing", "completed", "failed", "cancelled"]

export const Vendor = model.define("vendor", {
  id: model.id({ prefix: "vendor" }).primaryKey(),
  user_id: model.text(),
  company_name: model.text(),
  gstin: model.text().unique(),
  pan: model.text(),
  iec: model.text().nullable(),
  address: model.json(),
  bank_account: model.json(),
  kyc_status: model.enum(KYC_STATUSES).default("pending"),
  commission_rate: model.number().default(0),
  payout_schedule: model.enum(PAYOUT_SCHEDULES).default("monthly"),
  fulfillment_type: model.enum(FULFILLMENT_TYPES).default("own_inventory"),
  shipping_origin: model.json(),
  capabilities: model.json(),
  ratings: model.json(),
  metadata: model.json().nullable(),
})

export const VendorKYC = model.define("vendor_kyc", {
  id: model.id({ prefix: "vkyc" }).primaryKey(),
  vendor_id: model.text(),
  document_type: model.text(),
  document_url: model.text(),
  verified_at: model.dateTime().nullable(),
  verified_by: model.text().nullable(),
  rejection_reason: model.text().nullable(),
})

export const VendorBankAccount = model.define("vendor_bank_account", {
  id: model.id({ prefix: "vbank" }).primaryKey(),
  vendor_id: model.text(),
  account_holder_name: model.text(),
  account_number: model.text(),
  ifsc_code: model.text(),
  bank_name: model.text(),
  branch_name: model.text(),
  is_primary: model.boolean().default(true),
  verified_at: model.dateTime().nullable(),
})

export const VendorPayout = model.define("vendor_payout", {
  id: model.id({ prefix: "vpayout" }).primaryKey(),
  vendor_id: model.text(),
  amount: model.bigNumber(),
  tds_amount: model.bigNumber().default(0),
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

export const VendorCapability = model.define("vendor_capability", {
  id: model.id({ prefix: "vcap" }).primaryKey(),
  vendor_id: model.text().unique(),
  export_ready: model.boolean().default(false),
  domestic_ready: model.boolean().default(false),
  cod_supported: model.boolean().default(false),
  max_order_weight_kg: model.number().default(30),
})

export const VendorRating = model.define("vendor_rating", {
  id: model.id({ prefix: "vrate" }).primaryKey(),
  vendor_id: model.text().unique(),
  avg_rating: model.number().default(0),
  total_orders: model.number().default(0),
  on_time_ship_rate: model.number().default(0),
})
