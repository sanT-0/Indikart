import { MedusaService } from "@medusajs/utils"
import { Vendor, VendorKYC, VendorBankAccount, VendorPayout, VendorCapability, VendorRating } from "./models"

class VendorService extends MedusaService({
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorPayout,
  VendorCapability,
  VendorRating,
}) {}

export default VendorService
