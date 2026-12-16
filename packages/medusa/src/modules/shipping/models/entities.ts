import { model } from "@medusajs/utils"

const SHIPPING_PROVIDERS = ["shiprocket", "clickpost", "dhl", "fedex", "indiapost", "self"]
const SERVICE_LEVELS = ["express", "standard", "economy"]
const SHIPMENT_STATUSES = [
  "pending",
  "pickup_scheduled",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "failed",
  "returned",
  "cancelled",
]

export const VendorShippingProfile = model.define("vendor_shipping_profile", {
  id: model.id({ prefix: "shipprof" }).primaryKey(),
  name: model.text(),
  type: model.enum(SHIPPING_PROVIDERS).default("self"),
  vendor_id: model.text().nullable(),
  is_active: model.boolean().default(true),
})

export const ShippingZone = model.define("shipping_zone", {
  id: model.id({ prefix: "shipzone" }).primaryKey(),
  profile_id: model.text(),
  name: model.text(),
  countries: model.json(),
})

export const VendorShippingMethod = model.define("vendor_shipping_method", {
  id: model.id({ prefix: "shipmeth" }).primaryKey(),
  zone_id: model.text(),
  name: model.text(),
  provider: model.enum(SHIPPING_PROVIDERS),
  service_level: model.enum(SERVICE_LEVELS),
  estimated_days_min: model.number(),
  estimated_days_max: model.number(),
  provider_service_code: model.text().nullable(),
  is_active: model.boolean().default(true),
})

export const ShippingRate = model.define("shipping_rate", {
  id: model.id({ prefix: "shiprate" }).primaryKey(),
  method_id: model.text(),
  min_weight_kg: model.number(),
  max_weight_kg: model.number().nullable(),
  base_rate: model.bigNumber(),
  additional_per_kg: model.bigNumber().default(0),
  cod_charge: model.bigNumber().default(0),
  fuel_surcharge_pct: model.bigNumber().default(0),
  gst_rate: model.bigNumber().default(18),
  currency_code: model.text().default("INR"),
})

export const Shipment = model.define("shipment", {
  id: model.id({ prefix: "ship" }).primaryKey(),
  order_id: model.text(),
  vendor_id: model.text().nullable(),
  shipping_method_id: model.text(),
  shipping_address: model.json(),
  pickup_address: model.json().nullable(),
  tracking_number: model.text().nullable(),
  tracking_url: model.text().nullable(),
  status: model.enum(SHIPMENT_STATUSES).default("pending"),
  weight_kg: model.number(),
  dimensions: model.json().nullable(),
  provider_shipment_id: model.text().nullable(),
  pickup_scheduled_at: model.dateTime().nullable(),
  picked_up_at: model.dateTime().nullable(),
  delivered_at: model.dateTime().nullable(),
  label_url: model.text().nullable(),
  manifest_url: model.text().nullable(),
})

export const CountryShippingRule = model.define("country_shipping_rule", {
  id: model.id({ prefix: "csr" }).primaryKey(),
  country_code: model.text(),
  business_model: model.text().nullable(),
  is_allowed: model.boolean().default(true),
  shipping_fee: model.number().default(0),
  handling_fee: model.number().default(0),
  duty_pct: model.float().default(0),
  tax_pct: model.float().default(0),
  min_days: model.number().nullable(),
  max_days: model.number().nullable(),
  blocked_reason: model.text().nullable(),
  updated_by: model.text().nullable(),
})

export const TrackingEvent = model.define("tracking_event", {
  id: model.id({ prefix: "tevent" }).primaryKey(),
  shipment_id: model.text(),
  status: model.text(),
  description: model.text().nullable(),
  location: model.text().nullable(),
  event_time: model.dateTime(),
  provider_event_code: model.text().nullable(),
})
