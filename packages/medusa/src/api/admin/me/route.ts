import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ADMIN_ROLES, requireAdminRole } from "../../../lib/admin"

// Current operator + role, used by the admin app to gate navigation and pages.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ADMIN_ROLES)
  if (!actor) return
  res.json(actor)
}
