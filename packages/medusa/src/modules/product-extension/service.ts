import { MedusaService } from "@medusajs/utils"
import { ProductExportCompliance, ProductDomesticCompliance } from "./models"

class ProductExtensionService extends MedusaService({
  ProductExportCompliance,
  ProductDomesticCompliance,
}) {}

export default ProductExtensionService
