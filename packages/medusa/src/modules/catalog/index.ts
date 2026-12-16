import { Module } from "@medusajs/framework/utils"
import CatalogExtensionService from "./service"

export default Module("catalog_extension", {
  service: CatalogExtensionService,
})
