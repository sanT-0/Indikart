import { model } from "@medusajs/utils"

export const TaxonomyCountry = model.define("taxonomy_country", {
  code: model.text().primaryKey(),
  name: model.text(),
  currency_code: model.text(),
  dial_code: model.text().nullable(),
  is_active: model.boolean().default(true),
  is_export_destination: model.boolean().default(true),
  postcode_regex: model.text().nullable(),
  default_shipping_min_days: model.number().nullable(),
  default_shipping_max_days: model.number().nullable(),
  duty_display_text: model.text().nullable(),
  sort_order: model.number().default(0),
  updated_by: model.text().nullable(),
})

export const TaxonomyCurrency = model.define("taxonomy_currency", {
  code: model.text().primaryKey(),
  name: model.text(),
  symbol: model.text(),
  rate_to_inr: model.bigNumber().default(1),
  rate_source: model.text().default("manual"),
  rate_updated_at: model.dateTime().nullable(),
  is_active: model.boolean().default(true),
})

export const UnitOfMeasure = model.define("unit_of_measure", {
  code: model.text().primaryKey(),
  name: model.text(),
  symbol: model.text().nullable(),
  is_active: model.boolean().default(true),
  sort_order: model.number().default(0),
})
