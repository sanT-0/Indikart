import { MedusaService } from "@medusajs/utils"
import { ProductPriceRule, PricingPolicy, VendorPricingPolicy } from "./models"

class PricingExtensionService extends MedusaService({
  ProductPriceRule,
  PricingPolicy,
  VendorPricingPolicy,
}) {}

export default PricingExtensionService
