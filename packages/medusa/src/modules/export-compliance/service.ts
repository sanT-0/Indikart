import { MedusaService } from "@medusajs/utils"
import {
  HSCode,
  CommercialInvoice,
  PackingList,
  CertificateOfOrigin,
  ShippingBill,
  ExportLicense,
  BRC_FIRC,
} from "./models"

class ExportComplianceService extends MedusaService({
  HSCode,
  CommercialInvoice,
  PackingList,
  CertificateOfOrigin,
  ShippingBill,
  ExportLicense,
  BRC_FIRC,
}) {}

export default ExportComplianceService
