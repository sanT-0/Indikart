import { MedusaService } from "@medusajs/modules-sdk"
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
}) {
  async validateHSCode(code: string): Promise<HSCode | null> {
    return this.HSCodeRepository.findOne({ code, is_active: true })
  }

  async getExportCompliance(productId: string) {
    // Fetch product export compliance details
    return this.ExportComplianceRepository.findOne({ product_id: productId })
  }
}

export default ExportComplianceService
