import { model } from "@medusajs/utils"

const KYC_STATUSES = ["pending", "verified", "rejected", "expired"]
const PAYOUT_SCHEDULES = ["weekly", "biweekly", "monthly"]
const FULFILLMENT_TYPES = ["own_inventory", "dropship", "marketplace"]
const APPLICATION_STATUSES = [
  "started",
  "business_details",
  "kyc_upload",
  "compliance_check",
  "payout_setup",
  "completed",
  "rejected",
]

export const VendorApplication = model.define("vendor_application", {
  id: model.id({ prefix: "vapp" }).primaryKey(),
  user_id: model.text().unique(),
  email: model.text().unique(),
  phone: model.text().nullable(),
  email_verified: model.boolean().default(false),
  phone_verified: model.boolean().default(false),
  entity_type: model.text().nullable(),
  legal_name: model.text().nullable(),
  trade_name: model.text().nullable(),
  pan: model.text().nullable(),
  gstin: model.text().nullable(),
  iec: model.text().nullable(),
  address: model.json().nullable(),
  business_category: model.json().nullable(),
  bank_account: model.json().nullable(),
  status: model.enum(APPLICATION_STATUSES).default("started"),
  rejection_reason: model.text().nullable(),
  gsp_response: model.json().nullable(),
})

export const VendorKYCDocument = model.define("vendor_kyc_document", {
  id: model.id({ prefix: "vkycd" }).primaryKey(),
  application_id: model.text(),
  document_type: model.text(),
  file_url: model.text(),
  file_name: model.text(),
  file_size: model.number(),
  mime_type: model.text(),
  ocr_data: model.json().nullable(),
  status: model.text().default("uploaded"),
  // Private inline copy when object storage (R2) is not configured.
  content_base64: model.text().nullable(),
})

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

const SHIPMENT_STATUSES = ["packed", "shipped", "delivered", "returned"]
const SHIPMENT_RESPONSIBILITIES = ["vendor_managed", "indikartz_managed", "combined"]
const SHIPMENT_EVENT_STATUSES = [
  "packed",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "exception",
  "returned",
]
const SHIPMENT_EVENT_SOURCES = ["manual", "provider_webhook"]

// Per-vendor shipment state for an order. An order can contain products from
// several vendors, so tracking lives here instead of on Medusa's order.
export const VendorShipment = model.define("vendor_shipment", {
  id: model.id({ prefix: "vship" }).primaryKey(),
  order_id: model.text(),
  vendor_id: model.text(),
  carrier: model.text(),
  tracking_number: model.text(),
  tracking_url: model.text().nullable(),
  status: model.enum(SHIPMENT_STATUSES).default("shipped"),
  responsibility: model.enum(SHIPMENT_RESPONSIBILITIES).default("vendor_managed"),
  shipped_at: model.dateTime().nullable(),
  delivered_at: model.dateTime().nullable(),
})

// Order lines covered by a shipment. Shipments with no rows are legacy
// single-shipment records and cover the vendor's whole order.
export const VendorShipmentItem = model.define("vendor_shipment_item", {
  id: model.id({ prefix: "vshipi" }).primaryKey(),
  shipment_id: model.text(),
  order_line_item_id: model.text(),
  quantity: model.float(),
})

// Append-only manual/provider tracking history for a shipment.
export const VendorShipmentEvent = model.define("vendor_shipment_event", {
  id: model.id({ prefix: "vshev" }).primaryKey(),
  shipment_id: model.text(),
  status: model.enum(SHIPMENT_EVENT_STATUSES).default("shipped"),
  location: model.text().nullable(),
  note: model.text().nullable(),
  source: model.enum(SHIPMENT_EVENT_SOURCES).default("manual"),
})

const ACCEPTANCE_STATUSES = ["pending", "accepted", "rejected"]

export const VendorOrderAcceptance = model.define("vendor_order_acceptance", {
  id: model.id({ prefix: "voacc" }).primaryKey(),
  order_id: model.text(),
  vendor_id: model.text(),
  status: model.enum(ACCEPTANCE_STATUSES).default("pending"),
  accepted_at: model.dateTime().nullable(),
  rejected_reason: model.text().nullable(),
})
