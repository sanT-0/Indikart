import { MedusaService } from "@medusajs/utils"
import {
  Category,
  ProductCategoryLink,
  ProductExtension,
  ProductCountryAvailability,
  ProductDocument,
  ProductReview,
} from "./models"

class CatalogExtensionService extends MedusaService({
  Category,
  ProductCategoryLink,
  ProductExtension,
  ProductCountryAvailability,
  ProductDocument,
  ProductReview,
}) {}

export default CatalogExtensionService
