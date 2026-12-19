import { model } from "@medusajs/utils"

const SUPPLIER_STATUSES = ["pending", "active", "inactive"]

export const Supplier = model.define("supplier", {
  id: model.id({ prefix: "sup" }).primaryKey(),
  company_name: model.text(),
  contact_name: model.text().nullable(),
  email: model.text().unique(),
  phone: model.text().nullable(),
  pan: model.text().nullable(),
  gstin: model.text().nullable(),
  address: model.text().nullable(),
  city: model.text().nullable(),
  state: model.text().nullable(),
  country_code: model.text().default("IN"),
  postal_code: model.text().nullable(),
  status: model.enum(SUPPLIER_STATUSES).default("pending"),
  verified_at: model.dateTime().nullable(),
  verified_by: model.text().nullable(),
  linked_vendor_id: model.text().nullable(),
  created_by: model.text().nullable(),
})

export const SupplierAccount = model.define("supplier_account", {
  id: model.id({ prefix: "supacc" }).primaryKey(),
  supplier_id: model.text(),
  auth_identity_id: model.text().unique(),
  email: model.text(),
})

const PO_STATUSES = [
  "draft",
  "sent",
  "confirmed",
  "rejected",
  "ready",
  "dispatched",
  "received",
  "cancelled",
]
const PO_DOCUMENT_KINDS = ["quote", "invoice", "packing_list", "qc_report", "other"]
const RECEIPT_QUALITY = ["pending", "passed", "partial", "failed"]

export const SupplierPurchaseOrder = model.define("supplier_purchase_order", {
  id: model.id({ prefix: "spo" }).primaryKey(),
  number: model.text().unique(),
  order_id: model.text(),
  supplier_id: model.text(),
  status: model.enum(PO_STATUSES).default("draft"),
  currency_code: model.text().default("inr"),
  subtotal: model.bigNumber(),
  shipping_cost: model.bigNumber().default(0),
  tax_total: model.bigNumber().default(0),
  total: model.bigNumber(),
  expected_delivery_date: model.dateTime().nullable(),
  payment_terms: model.text().nullable(),
  notes: model.text().nullable(),
  confirmed_at: model.dateTime().nullable(),
  dispatched_at: model.dateTime().nullable(),
  created_by: model.text().nullable(),
  metadata: model.json().nullable(),
})

export const SupplierPurchaseItem = model.define("supplier_purchase_item", {
  id: model.id({ prefix: "spoi" }).primaryKey(),
  purchase_order_id: model.text(),
  product_id: model.text().nullable(),
  variant_id: model.text().nullable(),
  description: model.text(),
  quantity: model.float(),
  unit_code: model.text().default("piece"),
  unit_cost: model.bigNumber(),
  line_total: model.bigNumber(),
  received_qty: model.float().default(0),
})

export const SupplierPODocument = model.define("supplier_po_document", {
  id: model.id({ prefix: "spod" }).primaryKey(),
  purchase_order_id: model.text(),
  kind: model.enum(PO_DOCUMENT_KINDS).default("other"),
  file_key: model.text().nullable(),
  original_name: model.text(),
  mime_type: model.text().default("application/octet-stream"),
  size_bytes: model.number().default(0),
  uploaded_by: model.text().nullable(),
  // Private copy when object storage (R2) is not configured.
  content_base64: model.text().nullable(),
})

export const GoodsReceipt = model.define("goods_receipt", {
  id: model.id({ prefix: "grn" }).primaryKey(),
  purchase_order_id: model.text(),
  received_at: model.dateTime(),
  received_by: model.text().nullable(),
  quality_status: model.enum(RECEIPT_QUALITY).default("pending"),
  notes: model.text().nullable(),
})
