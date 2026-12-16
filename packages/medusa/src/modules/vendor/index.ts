import { Module } from "@medusajs/framework/utils"
import VendorService from "./service"

export default Module("vendor", {
  service: VendorService,
})
