import { MedusaService } from "@medusajs/utils"
import {
  NotificationOutbox,
  Quotation,
  QuotationEvent,
  QuotationItem,
  Rfq,
  RfqAttachment,
  RfqItem,
} from "./models"

class RfqService extends MedusaService({
  Rfq,
  RfqItem,
  RfqAttachment,
  Quotation,
  QuotationItem,
  QuotationEvent,
  NotificationOutbox,
}) {}

export default RfqService
