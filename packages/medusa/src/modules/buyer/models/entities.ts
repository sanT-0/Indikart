import { model } from "@medusajs/utils"

const BUYER_TYPES = ["individual", "business"]

export const BuyerProfile = model.define("buyer_profile", {
  id: model.id({ prefix: "bprof" }).primaryKey(),
  customer_id: model.text().unique(),
  buyer_type: model.enum(BUYER_TYPES).default("individual"),
  phone: model.text().nullable(),
  preferred_country: model.text().nullable(),
  preferred_currency: model.text().nullable(),
})

export const BusinessProfile = model.define("business_profile", {
  id: model.id({ prefix: "bizprof" }).primaryKey(),
  customer_id: model.text().unique(),
  company_name: model.text(),
  business_type: model.text().nullable(),
  registration_number: model.text().nullable(),
  tax_id: model.text().nullable(),
  country_code: model.text().nullable(),
  website: model.text().nullable(),
  contact_name: model.text().nullable(),
  contact_phone: model.text().nullable(),
  verified: model.boolean().default(false),
  verified_by: model.text().nullable(),
  verified_at: model.dateTime().nullable(),
})
