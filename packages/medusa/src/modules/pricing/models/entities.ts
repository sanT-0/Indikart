import { model } from "@medusajs/utils"

const RULE_KINDS = ["wholesale", "tier"]
const BUYER_TYPES = ["all", "business"]
const RULE_STATUSES = ["pending", "approved", "rejected"]

export const ProductPriceRule = model.define("product_price_rule", {
  id: model.id({ prefix: "prule" }).primaryKey(),
  product_id: model.text(),
  variant_id: model.text().nullable(),
  vendor_id: model.text().nullable(),
  kind: model.enum(RULE_KINDS),
  buyer_type: model.enum(BUYER_TYPES).default("all"),
  min_qty: model.number(),
  max_qty: model.number().nullable(),
  unit_price: model.bigNumber(),
  currency_code: model.text().default("inr"),
  valid_from: model.dateTime().nullable(),
  valid_until: model.dateTime().nullable(),
  status: model.enum(RULE_STATUSES).default("pending"),
  rejection_reason: model.text().nullable(),
  created_by: model.text().nullable(),
  updated_by: model.text().nullable(),
  reviewed_by: model.text().nullable(),
  reviewed_at: model.dateTime().nullable(),
})

export const PricingPolicy = model.define("pricing_policy", {
  key: model.text().primaryKey(),
  value: model.json().nullable(),
  updated_by: model.text().nullable(),
})

export const VendorPricingPolicy = model.define("vendor_pricing_policy", {
  id: model.id({ prefix: "vpp" }).primaryKey(),
  vendor_id: model.text().unique(),
  max_discount_pct: model.number().nullable(),
  can_offer_tiers: model.boolean().default(true),
  can_offer_rfq: model.boolean().default(true),
  can_negotiate: model.boolean().default(true),
  tier_max_count: model.number().nullable(),
  updated_by: model.text().nullable(),
})
