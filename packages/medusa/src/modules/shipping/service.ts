import { MedusaService } from "@medusajs/modules-sdk"
import {
  ShippingProfile,
  ShippingZone,
  ShippingMethod,
  ShippingRate,
  Shipment,
  TrackingEvent,
} from "./models"

class ShippingService extends MedusaService({
  ShippingProfile,
  ShippingZone,
  ShippingMethod,
  ShippingRate,
  Shipment,
  TrackingEvent,
}) {}

export default ShippingService
