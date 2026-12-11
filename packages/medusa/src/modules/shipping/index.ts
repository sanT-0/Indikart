import { Module } from "@medusajs/framework/utils"
import ShippingService from "./service"

export default Module("shipping", {
  service: ShippingService,
})
