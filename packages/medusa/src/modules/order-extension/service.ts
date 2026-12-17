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
  PaymentRecord,
  PaymentWebhookEvent,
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
  PaymentRecord,
  PaymentWebhookEvent,
}) {}

export default OrderExtensionService
