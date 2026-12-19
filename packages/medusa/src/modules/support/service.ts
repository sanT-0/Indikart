import { MedusaService } from "@medusajs/utils"
import { SupportTicket, SupportTicketMessage } from "./models"

class SupportService extends MedusaService({
  SupportTicket,
  SupportTicketMessage,
}) {}

export default SupportService
