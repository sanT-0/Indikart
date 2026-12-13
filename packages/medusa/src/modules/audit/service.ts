import { MedusaService } from "@medusajs/utils"
import { AdminAuditLog } from "./models"

class AuditService extends MedusaService({ AdminAuditLog }) {}

export default AuditService
