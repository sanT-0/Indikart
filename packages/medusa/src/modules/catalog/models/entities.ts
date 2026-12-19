import { model } from "@medusajs/utils"

export const Category = model.define("category", {
  id: model.id({ prefix: "cat" }).primaryKey(),
  parent_id: model.text().nullable(),
  name: model.text(),
  slug: model.text().unique(),
  description: model.text().nullable(),
  image_url: model.text().nullable(),
  sort_order: model.number().default(0),
  is_active: model.boolean().default(true),
})

export const ProductCategoryLink = model.define("product_category_link", {
  id: model.id({ prefix: "pcat" }).primaryKey(),
  product_id: model.text(),
  category_id: model.text(),
})

export const ProductExtension = model.define("product_extension", {
  id: model.id({ prefix: "pext" }).primaryKey(),
  product_id: model.text().unique(),
  unit_code: model.text().default("piece"),
  moq: model.number().default(1),
  max_qty_per_order: model.number().nullable(),
  weight_grams: model.number().nullable(),
  length_mm: model.number().nullable(),
  width_mm: model.number().nullable(),
  height_mm: model.number().nullable(),
  packaging_type: model.text().nullable(),
  packaging_notes: model.text().nullable(),
  rfq_only: model.boolean().default(false),
  rfq_required_above: model.number().nullable(),
  negotiated_pricing_allowed: model.boolean().default(true),
  shelf_life_days: model.number().nullable(),
  storage_instructions: model.text().nullable(),
  is_exportable: model.boolean().default(true),
})

export const ProductCountryAvailability = model.define("product_country_availability", {
  id: model.id({ prefix: "pca" }).primaryKey(),
  product_id: model.text(),
  country_code: model.text(),
  is_available: model.boolean().default(true),
  restriction_reason: model.text().nullable(),
  lead_days: model.number().nullable(),
  updated_by: model.text().nullable(),
  verification_status: model.text().default("pending"),
  verified_by: model.text().nullable(),
  verified_at: model.dateTime().nullable(),
})

export const ProductDocument = model.define("product_document", {
  id: model.id({ prefix: "pdoc" }).primaryKey(),
  product_id: model.text(),
  vendor_id: model.text().nullable(),
  kind: model.text().default("other"),
  file_key: model.text(),
  file_name: model.text(),
  mime_type: model.text(),
  size_bytes: model.number().default(0),
  is_private: model.boolean().default(true),
  uploaded_by: model.text().nullable(),
  // Private inline copy when object storage (R2) is not configured.
  content_base64: model.text().nullable(),
})

// Phase 8 post-delivery product reviews. Buyers submit against a delivered
// order; admins moderate (pending → published | rejected) before the PDP shows
// them. One review per customer per order+product (enforced in the route).
const REVIEW_STATUSES = ["pending", "published", "rejected"] as const

export const ProductReview = model.define("product_review", {
  id: model.id({ prefix: "prev" }).primaryKey(),
  product_id: model.text(),
  vendor_id: model.text().nullable(),
  order_id: model.text(),
  order_line_item_id: model.text().nullable(),
  customer_id: model.text(),
  customer_email: model.text(),
  rating: model.number(),
  title: model.text().nullable(),
  body: model.text(),
  status: model.text().default("pending"),
  moderated_by: model.text().nullable(),
  moderated_at: model.dateTime().nullable(),
  moderation_note: model.text().nullable(),
})

export { REVIEW_STATUSES }
