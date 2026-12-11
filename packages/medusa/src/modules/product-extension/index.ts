import { Module } from "@medusajs/framework/utils"
import ProductExtensionService from "./service"

export default Module("product_extension", {
  service: ProductExtensionService,
})
