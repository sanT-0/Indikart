import { MedusaService } from "@medusajs/utils"
import {
  VendorShippingProfile,
  ShippingZone,
  VendorShippingMethod,
  ShippingRate,
  CountryShippingRule,
  Shipment,
  TrackingEvent,
} from "./models"

class ShippingService extends MedusaService({
  VendorShippingProfile,
  ShippingZone,
  VendorShippingMethod,
  ShippingRate,
  CountryShippingRule,
  Shipment,
  TrackingEvent,
}) {}

export default ShippingService
