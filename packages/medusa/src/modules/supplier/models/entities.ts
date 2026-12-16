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
