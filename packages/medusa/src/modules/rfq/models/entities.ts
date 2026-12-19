import { model } from "@medusajs/utils"

const RFQ_STATUSES = [
  "submitted",
  "in_review",
  "quoted",
  "negotiating",
  "accepted",
  "rejected",
  "expired",
  "converted",
  "cancelled",
]
const QUOTATION_STATUSES = ["submitted", "accepted", "rejected", "superseded", "expired", "withdrawn"]
const NOTIFICATION_STATUSES = ["queued", "sent", "failed", "skipped"]

export const Rfq = model.define("rfq", {
  id: model.id({ prefix: "rfq" }).primaryKey(),
  number: model.text().unique(),
  customer_id: model.text().nullable(),
  contact_email: model.text(),
  contact_name: model.text().nullable(),
  company_name: model.text().nullable(),
  contact_phone: model.text().nullable(),
  buyer_type: model.text().default("individual"),
  destination_country: model.text(),
  destination_postal_code: model.text().nullable(),
  destination_city: model.text().nullable(),
  shipping_address: model.json().nullable(),
  incoterms: model.text().nullable(),
  target_currency: model.text().default("INR"),
  fx_rate_to_inr: model.float().default(1),
  status: model.enum(RFQ_STATUSES).default("submitted"),
  source: model.text().default("storefront"),
  path_reason: model.text().nullable(),
  assigned_vendor_id: model.text().nullable(),
  assigned_user_id: model.text().nullable(),
  notes: model.text().nullable(),
  converted_order_id: model.text().nullable(),
  converted_at: model.dateTime().nullable(),
  metadata: model.json().nullable(),
})

export const RfqItem = model.define("rfq_item", {
  id: model.id({ prefix: "rfqi" }).primaryKey(),
  rfq_id: model.text(),
  product_id: model.text(),
  variant_id: model.text().nullable(),
  vendor_id: model.text().nullable(),
  title: model.text(),
  handle: model.text().nullable(),
  quantity: model.number(),
  unit_code: model.text().default("piece"),
  retail_price: model.float().default(0),
  line_reason: model.text().nullable(),
  notes: model.text().nullable(),
})

// Attachment bytes stay private in the database and are only returned through
// authenticated owner/vendor/admin endpoints, never from a public URL.
export const RfqAttachment = model.define("rfq_attachment", {
  id: model.id({ prefix: "rfqa" }).primaryKey(),
  rfq_id: model.text(),
  uploaded_by_type: model.text().default("customer"),
  uploaded_by_id: model.text().nullable(),
  file_name: model.text(),
  mime_type: model.text().default("application/octet-stream"),
  byte_size: model.number().default(0),
  content_base64: model.text().nullable(),
})

export const Quotation = model.define("quotation", {
  id: model.id({ prefix: "quot" }).primaryKey(),
  rfq_id: model.text(),
  vendor_id: model.text().nullable(),
  version: model.number().default(1),
  status: model.enum(QUOTATION_STATUSES).default("submitted"),
  created_by_type: model.text().default("vendor"),
  created_by_id: model.text().nullable(),
  created_by_email: model.text().nullable(),
  currency_code: model.text().default("inr"),
  display_currency: model.text().default("INR"),
  fx_rate_to_inr: model.float().default(1),
  subtotal_inr: model.float().default(0),
  shipping_inr: model.float().default(0),
  handling_inr: model.float().default(0),
  duty_inr: model.float().default(0),
  tax_inr: model.float().default(0),
  total_inr: model.float().default(0),
  incoterms: model.text().nullable(),
  delivery_min_days: model.number().nullable(),
  delivery_max_days: model.number().nullable(),
  delivery_text: model.text().nullable(),
  valid_until: model.dateTime(),
  notes: model.text().nullable(),
  terms: model.text().nullable(),
  accepted_at: model.dateTime().nullable(),
  rejected_at: model.dateTime().nullable(),
  rejection_reason: model.text().nullable(),
  converted_order_id: model.text().nullable(),
})

export const QuotationItem = model.define("quotation_item", {
  id: model.id({ prefix: "quoti" }).primaryKey(),
  quotation_id: model.text(),
  rfq_id: model.text(),
  rfq_item_id: model.text().nullable(),
  product_id: model.text().nullable(),
  variant_id: model.text().nullable(),
  title: model.text(),
  quantity: model.number(),
  unit_price: model.float(),
  line_total: model.float(),
  lead_time_days: model.number().nullable(),
  notes: model.text().nullable(),
})

export const QuotationEvent = model.define("quotation_event", {
  id: model.id({ prefix: "qevt" }).primaryKey(),
  rfq_id: model.text(),
  quotation_id: model.text().nullable(),
  event: model.text(),
  actor_type: model.text().default("system"),
  actor_id: model.text().nullable(),
  actor_email: model.text().nullable(),
  note: model.text().nullable(),
  data: model.json().nullable(),
})

export const NotificationOutbox = model.define("notification_outbox", {
  id: model.id({ prefix: "notif" }).primaryKey(),
  channel: model.text().default("email"),
  template: model.text(),
  recipient_type: model.text(),
  recipient_id: model.text().nullable(),
  recipient_email: model.text(),
  subject: model.text(),
  payload: model.json().nullable(),
  status: model.enum(NOTIFICATION_STATUSES).default("queued"),
  entity_type: model.text().nullable(),
  entity_id: model.text().nullable(),
  sent_at: model.dateTime().nullable(),
  error: model.text().nullable(),
})
