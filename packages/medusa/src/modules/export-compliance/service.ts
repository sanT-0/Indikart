import { MedusaService } from "@medusajs/utils"
import {
  HSCode,
  ProductExportCompliance,
  CommercialInvoice,
  PackingList,
  CertificateOfOrigin,
  ShippingBill,
  ExportLicense,
  BRC_FIRC,
} from "./models"

class ExportComplianceService extends MedusaService({
  HSCode,
  ProductExportCompliance,
  CommercialInvoice,
  PackingList,
  CertificateOfOrigin,
  ShippingBill,
  ExportLicense,
  BRC_FIRC,
}) {}

export default ExportComplianceService
