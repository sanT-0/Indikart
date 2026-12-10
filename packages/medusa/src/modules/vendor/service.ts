import { MedusaService } from "@medusajs/modules-sdk"
import {
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorPayout,
  VendorCapability,
  VendorRating,
} from "./models"

class VendorService extends MedusaService({
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorPayout,
  VendorCapability,
  VendorRating,
}) {}

export default VendorService
