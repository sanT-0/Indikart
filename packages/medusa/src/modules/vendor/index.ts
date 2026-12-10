import { Module } from "@medusajs/modules-sdk"
import VendorService from "./service"

export const VENDOR_MODULE = "vendor"

@Module(VENDOR_MODULE, {
  service: VendorService,
})
class VendorModule {}

export default VendorModule
