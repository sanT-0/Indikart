import { model } from "@medusajs/utils"

const BUSINESS_MODELS = ["unassigned", "marketplace", "merchant_exporter"]
const SELLER_TYPES = ["vendor", "indikartz"]
const RESPONSIBILITIES = ["vendor", "indikartz"]
const HISTORY_SCOPES = ["order", "shipment", "payment", "export"]

export const OrderFinance = model.define("order_finance", {
  id: model.id({ prefix: "ofin" }).primaryKey(),
  order_id: model.text().unique(),
  business_model: model.enum(BUSINESS_MODELS).nullable(),
  currency_code: model.text().default("inr"),
  display_currency_code: model.text().default("inr"),
  base_currency: model.text().default("INR"),
  exchange_rate: model.float().default(1),
  rate_source: model.text().default("manual"),
  rate_captured_at: model.dateTime().nullable(),
  product_total: model.bigNumber(),
  shipping_total: model.bigNumber().default(0),
  handling_total: model.bigNumber().default(0),
  tax_total: model.bigNumber().default(0),
  duty_estimate: model.bigNumber().default(0),
  platform_fee: model.bigNumber().default(0),
  grand_total: model.bigNumber(),
  seller_type: model.enum(SELLER_TYPES).default("vendor"),
  settlement_responsibility: model.enum(RESPONSIBILITIES).default("vendor"),
  snapshot: model.json().nullable(),
})

export const OrderLineExtension = model.define("order_line_extension", {
  id: model.id({ prefix: "ole" }).primaryKey(),
  order_id: model.text(),
  order_line_item_id: model.text().unique(),
  product_id: model.text(),
  variant_id: model.text().nullable(),
  vendor_id: model.text().nullable(),
  price_rule_id: model.text().nullable(),
  unit_code: model.text().default("piece"),
  unit_label: model.text().nullable(),
  requested_qty: model.number().nullable(),
  hs_code: model.text().nullable(),
  gst_rate: model.float().nullable(),
  country_of_origin: model.text().nullable(),
  weight_grams: model.number().nullable(),
  packaging_type: model.text().nullable(),
  price_snapshot: model.json().nullable(),
})

export const OrderStatusHistory = model.define("order_status_history", {
  id: model.id({ prefix: "osh" }).primaryKey(),
  order_id: model.text(),
  scope: model.enum(HISTORY_SCOPES).default("order"),
  status: model.text(),
  note: model.text().nullable(),
  changed_by: model.text().nullable(),
})
