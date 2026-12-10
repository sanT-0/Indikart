import { Module } from "@medusajs/modules-sdk"
import ShippingService from "./service"

export const SHIPPING_MODULE = "shipping"

@Module(SHIPPING_MODULE, {
  service: ShippingService,
})
class ShippingModule {}

export default ShippingModule
