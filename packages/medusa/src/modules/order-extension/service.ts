import { MedusaService } from "@medusajs/utils"
import {
  ExportOperation,
  MerchantOrderFinance,
  OrderBusinessModel,
  OrderExpense,
  OrderFinance,
  OrderLineExtension,
  OrderModelHistory,
  OrderRefund,
  OrderRefundItem,
  OrderStatusHistory,
  ShipmentException,
} from "./models"

class OrderExtensionService extends MedusaService({
  OrderFinance,
  OrderLineExtension,
  OrderStatusHistory,
  OrderBusinessModel,
  OrderModelHistory,
  OrderExpense,
  MerchantOrderFinance,
  OrderRefund,
  OrderRefundItem,
  ExportOperation,
  ShipmentException,
}) {}

export default OrderExtensionService
