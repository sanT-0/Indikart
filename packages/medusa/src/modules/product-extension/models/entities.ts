import { model } from "@medusajs/utils"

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
  verified_by: model.text().nullable(),
  verified_at: model.dateTime().nullable(),
})

export const ProductDomesticCompliance = model.define("product_domestic_compliance", {
  id: model.id({ prefix: "pdom" }).primaryKey(),
  product_id: model.text().unique(),
  is_domestic: model.boolean().default(true),
  hsn_code: model.text(),
  gst_rate: model.number(),
  is_exempt: model.boolean().default(false),
  exemption_notification: model.text().nullable(),
  fssai_license: model.text().nullable(),
  ayush_license: model.text().nullable(),
  domestic_price_adjustment: model.number().default(0),
})
