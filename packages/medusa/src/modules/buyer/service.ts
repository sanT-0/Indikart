import { MedusaService } from "@medusajs/utils"
import { BuyerProfile, BusinessProfile } from "./models"

class BuyerService extends MedusaService({
  BuyerProfile,
  BusinessProfile,
}) {}

export default BuyerService
