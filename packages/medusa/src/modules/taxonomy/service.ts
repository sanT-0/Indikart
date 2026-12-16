import { MedusaService } from "@medusajs/utils"
import { TaxonomyCountry, TaxonomyCurrency, UnitOfMeasure } from "./models"

class TaxonomyService extends MedusaService({
  TaxonomyCountry,
  TaxonomyCurrency,
  UnitOfMeasure,
}) {}

export default TaxonomyService
