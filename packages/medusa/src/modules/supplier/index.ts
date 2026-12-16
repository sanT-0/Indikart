import { Module } from "@medusajs/framework/utils"
import SupplierService from "./service"

export default Module("supplier", {
  service: SupplierService,
})
