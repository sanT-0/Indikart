import { MedusaService } from "@medusajs/utils"
import {
  GoodsReceipt,
  Supplier,
  SupplierAccount,
  SupplierPODocument,
  SupplierPurchaseItem,
  SupplierPurchaseOrder,
} from "./models"

class SupplierService extends MedusaService({
  Supplier,
  SupplierAccount,
  SupplierPurchaseOrder,
  SupplierPurchaseItem,
  SupplierPODocument,
  GoodsReceipt,
}) {}

export default SupplierService
