import { MedusaService } from "@medusajs/utils"
import { OrderFinance, OrderLineExtension, OrderStatusHistory } from "./models"

class OrderExtensionService extends MedusaService({
  OrderFinance,
  OrderLineExtension,
  OrderStatusHistory,
}) {}

export default OrderExtensionService
