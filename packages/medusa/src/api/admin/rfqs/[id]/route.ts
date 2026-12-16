import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ADMIN_ROLES, requireAdminRole } from "../../../../lib/admin"
import { loadRfqDetail } from "../../../../lib/rfq-service"

// Admin RFQ detail with all quotation versions, events, attachments metadata and outbox hints.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return
  const detail = await loadRfqDetail(req.scope, req.params.id)
  if (!detail) {
    res.status(404).json({ message: "RFQ not found." })
    return
  }
  res.json(detail)
}
