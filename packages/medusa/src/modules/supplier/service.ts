import { MedusaService } from "@medusajs/utils"
import { Supplier, SupplierAccount } from "./models"

class SupplierService extends MedusaService({
  Supplier,
  SupplierAccount,
}) {}

export default SupplierService
