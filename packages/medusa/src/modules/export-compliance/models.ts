import { model } from "@medusajs/utils"

const SHIPPING_BILL_STATUSES = ["draft", "submitted", "assessed", "paid", "let_export_order", "exported"]
const BRC_FIRC_TYPES = ["BRC", "FIRC"]

export const HSCode = model.define("hs_code", {
  id: model.id({ prefix: "hs" }).primaryKey(),
  code: model.text().unique(),
  description: model.text(),
  parent_code: model.text().nullable(),
  level: model.number().default(0),
  is_active: model.boolean().default(true),
  gst_rate: model.number().nullable(),
  export_policy: model.text().nullable(),
  import_policy: model.text().nullable(),
  metadata: model.json().nullable(),
})

export const ProductExportCompliance = model.define("product_export_compliance", {
  id: model.id({ prefix: "pexp" }).primaryKey(),
  product_id: model.text().unique(),
  is_exportable: model.boolean().default(true),
  hs_code: model.text(),
  origin_country: model.text().default("IN"),
  manufacturer: model.text().nullable(),
  certifications: model.json().nullable(),
  requires_license: model.boolean().default(false),
  license_type: model.text().nullable(),
  license_number: model.text().nullable(),
  license_expiry: model.dateTime().nullable(),
  restricted_countries: model.json().nullable(),
  restricted_ports: model.json().nullable(),
  export_price_adjustment: model.number().default(0),
  export_brand_name: model.text().nullable(),
})

export const CommercialInvoice = model.define("commercial_invoice", {
  id: model.id({ prefix: "cinv" }).primaryKey(),
  order_id: model.text().unique(),
  invoice_number: model.text(),
  invoice_date: model.dateTime(),
  seller_name: model.text(),
  seller_address: model.text(),
  seller_gstin: model.text(),
  seller_iec: model.text(),
  buyer_name: model.text(),
  buyer_address: model.text(),
  buyer_country: model.text(),
  buyer_tax_id: model.text().nullable(),
  items: model.json(),
  total_value: model.bigNumber(),
  currency_code: model.text(),
  exchange_rate: model.number(),
  incoterms: model.text().nullable(),
  port_of_loading: model.text().nullable(),
  port_of_discharge: model.text().nullable(),
  vessel_flight: model.text().nullable(),
  pdf_url: model.text().nullable(),
  is_submitted: model.boolean().default(false),
})

export const PackingList = model.define("packing_list", {
  id: model.id({ prefix: "plist" }).primaryKey(),
  order_id: model.text().unique(),
  list_number: model.text(),
  list_date: model.dateTime(),
  packages: model.json(),
  total_weight_kg: model.bigNumber(),
  total_volume_cbm: model.bigNumber(),
  pdf_url: model.text().nullable(),
})

export const CertificateOfOrigin = model.define("certificate_of_origin", {
  id: model.id({ prefix: "coo" }).primaryKey(),
  order_id: model.text().unique(),
  coo_number: model.text(),
  issue_date: model.dateTime(),
  expiry_date: model.dateTime(),
  issuing_authority: model.text(),
  preferential_treatment: model.text(),
  pdf_url: model.text().nullable(),
  is_submitted: model.boolean().default(false),
})

export const ShippingBill = model.define("shipping_bill", {
  id: model.id({ prefix: "sbill" }).primaryKey(),
  order_id: model.text().unique(),
  sb_number: model.text(),
  sb_date: model.dateTime(),
  iec_number: model.text(),
  ad_code: model.text(),
  port_code: model.text(),
  status: model.enum(SHIPPING_BILL_STATUSES).default("draft"),
  items: model.json(),
  total_fob_value: model.bigNumber(),
  duty_amount: model.bigNumber().default(0),
  assessed_at: model.dateTime().nullable(),
  let_export_order_date: model.dateTime().nullable(),
  exported_at: model.dateTime().nullable(),
  pdf_url: model.text().nullable(),
  acknowledgment_number: model.text().nullable(),
})

export const ExportLicense = model.define("export_license", {
  id: model.id({ prefix: "elic" }).primaryKey(),
  vendor_id: model.text().unique(),
  license_type: model.text(),
  license_number: model.text(),
  issued_by: model.text(),
  issue_date: model.dateTime(),
  expiry_date: model.dateTime(),
  covered_hs_codes: model.json().nullable(),
  covered_countries: model.json().nullable(),
  pdf_url: model.text().nullable(),
  is_active: model.boolean().default(true),
})

export const BRC_FIRC = model.define("brc_firc", {
  id: model.id({ prefix: "bfirc" }).primaryKey(),
  order_id: model.text().unique(),
  vendor_id: model.text(),
  type: model.enum(BRC_FIRC_TYPES),
  reference_number: model.text(),
  issue_date: model.dateTime(),
  bank_name: model.text(),
  amount_inr: model.bigNumber(),
  amount_foreign: model.bigNumber(),
  foreign_currency: model.text(),
  exchange_rate: model.number(),
  pdf_url: model.text().nullable(),
  is_submitted_to_bank: model.boolean().default(false),
})
