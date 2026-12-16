import { MedusaService } from "@medusajs/utils"
import {
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorCapability,
  VendorRating,
  VendorApplication,
  VendorKYCDocument,
  VendorShipment,
} from "./models"

class VendorService extends MedusaService({
  Vendor,
  VendorKYC,
  VendorBankAccount,
  VendorCapability,
  VendorRating,
  VendorApplication,
  VendorKYCDocument,
  VendorShipment,
}) {}

export default VendorService
