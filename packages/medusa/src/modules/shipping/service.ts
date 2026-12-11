import { MedusaService } from "@medusajs/utils"
import {
  VendorShippingProfile,
  ShippingZone,
  VendorShippingMethod,
  ShippingRate,
  Shipment,
  TrackingEvent,
} from "./models"

class ShippingService extends MedusaService({
  VendorShippingProfile,
  ShippingZone,
  VendorShippingMethod,
  ShippingRate,
  Shipment,
  TrackingEvent,
}) {}

export default ShippingService
