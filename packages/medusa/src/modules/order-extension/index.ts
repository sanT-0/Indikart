import { Module } from "@medusajs/framework/utils"
import OrderExtensionService from "./service"

export default Module("order_extension", {
  service: OrderExtensionService,
})
