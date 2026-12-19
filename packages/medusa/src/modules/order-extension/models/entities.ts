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

const ORDER_MODELS = ["marketplace", "merchant_exporter"]
const MODEL_STATUSES = ["assigned", "locked"]
const EXPORT_STATUSES = ["awaiting", "docs_approved", "dispatched", "delivered"]
const EXPORT_CUSTOMS_STATUSES = ["pending", "cleared", "held"]
const EXCEPTION_KINDS = ["delayed", "damaged", "lost", "customs_hold"]
const EXCEPTION_STATUSES = ["open", "resolved"]
const EXPENSE_KINDS = ["supplier_cost", "freight", "handling", "platform_fee", "tax", "duty", "other"]
const REFUND_KINDS = ["full", "partial"]
const REFUND_STATUSES = ["requested", "approved", "rejected", "processing", "processed", "failed"]
const REFUND_REQUESTERS = ["customer", "vendor", "user"]

export const OrderBusinessModel = model.define("order_business_model", {
  id: model.id({ prefix: "obm" }).primaryKey(),
  order_id: model.text().unique(),
  model: model.enum(ORDER_MODELS).default("marketplace"),
  status: model.enum(MODEL_STATUSES).default("assigned"),
  assigned_by: model.text().nullable(),
  assigned_at: model.dateTime().nullable(),
  locked_by: model.text().nullable(),
  locked_at: model.dateTime().nullable(),
  change_reason: model.text().nullable(),
  previous_model: model.text().nullable(),
})

export const OrderModelHistory = model.define("order_model_history", {
  id: model.id({ prefix: "omh" }).primaryKey(),
  order_id: model.text(),
  from_model: model.text().nullable(),
  to_model: model.text(),
  reason: model.text().default(""),
  changed_by: model.text(),
  changed_email: model.text().nullable(),
  changed_at: model.dateTime(),
})

export const OrderExpense = model.define("order_expense", {
  id: model.id({ prefix: "oexp" }).primaryKey(),
  order_id: model.text(),
  purchase_order_id: model.text().nullable(),
  kind: model.enum(EXPENSE_KINDS),
  amount: model.bigNumber(),
  currency_code: model.text().default("inr"),
  description: model.text().nullable(),
  incurred_at: model.dateTime().nullable(),
  created_by: model.text().nullable(),
})

export const MerchantOrderFinance = model.define("merchant_order_finance", {
  id: model.id({ prefix: "mofin" }).primaryKey(),
  order_id: model.text().unique(),
  currency_code: model.text().default("inr"),
  revenue: model.bigNumber(),
  supplier_cost: model.bigNumber().default(0),
  shipping_expense: model.bigNumber().default(0),
  handling_expense: model.bigNumber().default(0),
  other_expenses: model.bigNumber().default(0),
  refunds: model.bigNumber().default(0),
  adjustments: model.bigNumber().default(0),
  gross_margin: model.bigNumber(),
  margin_pct: model.float().default(0),
  computed_at: model.dateTime().nullable(),
  snapshot: model.json().nullable(),
})

// Medusa's payment module already owns the `refund` table, so our order refund
// workflow uses `order_refund` / `order_refund_item`.
export const OrderRefund = model.define("order_refund", {
  id: model.id({ prefix: "oref" }).primaryKey(),
  order_id: model.text(),
  business_model: model.text(),
  amount: model.bigNumber(),
  currency_code: model.text().default("inr"),
  reason: model.text(),
  kind: model.enum(REFUND_KINDS).default("partial"),
  status: model.enum(REFUND_STATUSES).default("requested"),
  requested_by_type: model.enum(REFUND_REQUESTERS).default("user"),
  requested_by_id: model.text().nullable(),
  approved_by: model.text().nullable(),
  approved_at: model.dateTime().nullable(),
  provider: model.text().nullable(),
  provider_refund_ref: model.text().nullable(),
  processed_at: model.dateTime().nullable(),
  restock: model.boolean().default(false),
  notes: model.text().nullable(),
})

export const OrderRefundItem = model.define("order_refund_item", {
  id: model.id({ prefix: "orefi" }).primaryKey(),
  refund_id: model.text(),
  order_line_item_id: model.text(),
  quantity: model.float(),
  amount: model.bigNumber(),
})

export const ExportOperation = model.define("export_operation", {
  id: model.id({ prefix: "expo" }).primaryKey(),
  order_id: model.text().unique(),
  status: model.enum(EXPORT_STATUSES).default("awaiting"),
  checklist: model.json().nullable(),
  shipping_instructions: model.text().nullable(),
  customs_status: model.enum(EXPORT_CUSTOMS_STATUSES).default("pending"),
  approved_by: model.text().nullable(),
  approved_at: model.dateTime().nullable(),
  dispatched_at: model.dateTime().nullable(),
  delivered_at: model.dateTime().nullable(),
  updated_by: model.text().nullable(),
})

export const ShipmentException = model.define("shipment_exception", {
  id: model.id({ prefix: "shex" }).primaryKey(),
  order_id: model.text(),
  shipment_id: model.text().nullable(),
  kind: model.enum(EXCEPTION_KINDS),
  status: model.enum(EXCEPTION_STATUSES).default("open"),
  note: model.text(),
  resolution: model.text().nullable(),
  reported_by: model.text().nullable(),
  resolved_by: model.text().nullable(),
  resolved_at: model.dateTime().nullable(),
})

// Phase 7 payments: one row per payment attempt against an order. The manual
// dev provider captures immediately; COD stays pending until delivery; Stripe
// and Razorpay records move through provider webhooks.
const PAYMENT_RECORD_STATUSES = [
  "requires_payment",
  "pending",
  "captured",
  "failed",
  "refunded",
  "partially_refunded",
]

export const PaymentRecord = model.define("payment_record", {
  id: model.id({ prefix: "pay" }).primaryKey(),
  order_id: model.text(),
  provider: model.text(),
  provider_reference: model.text().nullable(),
  amount: model.bigNumber(),
  currency_code: model.text().default("inr"),
  status: model.enum(PAYMENT_RECORD_STATUSES).default("requires_payment"),
  client_secret: model.text().nullable(),
  failure_reason: model.text().nullable(),
  raw_payload: model.json().nullable(),
  captured_at: model.dateTime().nullable(),
})

// Idempotency ledger for provider webhooks: the unique (provider, event_id)
// index makes duplicate deliveries no-ops (status 'duplicate').
const WEBHOOK_EVENT_STATUSES = ["processed", "duplicate", "ignored", "failed"]

export const PaymentWebhookEvent = model.define("payment_webhook_event", {
  id: model.id({ prefix: "pweb" }).primaryKey(),
  provider: model.text(),
  event_id: model.text(),
  type: model.text(),
  payload: model.json().nullable(),
  payment_record_id: model.text().nullable(),
  status: model.enum(WEBHOOK_EVENT_STATUSES).default("processed"),
  error: model.text().nullable(),
  processed_at: model.dateTime().nullable(),
})
