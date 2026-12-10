import { MedusaService } from "@medusajs/modules-sdk"
import { ProductExportCompliance, ProductDomesticCompliance } from "./models"

class ProductExtensionService extends MedusaService({
  ProductExportCompliance,
  ProductDomesticCompliance,
}) {}

export default ProductExtensionService
