import { MedusaService } from "@medusajs/utils"
import {
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorCapability,
  VendorRating,
  VendorApplication,
  VendorKYCDocument,
} from "./models"

class VendorService extends MedusaService({
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorCapability,
  VendorRating,
  VendorApplication,
  VendorKYCDocument,
}) {}

export default VendorService
