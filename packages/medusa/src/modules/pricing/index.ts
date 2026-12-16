import { Module } from "@medusajs/framework/utils"
import PricingExtensionService from "./service"

export default Module("pricing_extension", {
  service: PricingExtensionService,
})
