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
  VendorShipmentItem,
  VendorShipmentEvent,
  VendorOrderAcceptance,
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
  VendorShipmentItem,
  VendorShipmentEvent,
  VendorOrderAcceptance,
}) {}

export default VendorService
