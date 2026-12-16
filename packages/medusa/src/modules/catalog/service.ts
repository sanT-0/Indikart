import { MedusaService } from "@medusajs/utils"
import {
  Category,
  ProductCategoryLink,
  ProductExtension,
  ProductCountryAvailability,
  ProductDocument,
} from "./models"

class CatalogExtensionService extends MedusaService({
  Category,
  ProductCategoryLink,
  ProductExtension,
  ProductCountryAvailability,
  ProductDocument,
}) {}

export default CatalogExtensionService
