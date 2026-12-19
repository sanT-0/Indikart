import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ADMIN_ROLES, requireAdminRole } from "../../../../../../lib/admin"
import { canReadAttachment } from "../../../../../../lib/rfq-access"

// Private attachment download for signed-in operators.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return
  const attachment = await canReadAttachment(req.scope, req.params.id, req.params.attachmentId)
  if (!attachment) {
    res.status(404).json({ message: "Attachment not found." })
    return
  }
  res.json({ attachment })
}
