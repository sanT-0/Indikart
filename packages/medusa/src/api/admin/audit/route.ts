import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../lib/admin"

// Admin-only read of the operator audit trail, newest first.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin"]))) return

  const audit = req.scope.resolve("admin_audit") as any
  const limit = Math.min(Number(req.query.limit) || 100, 200)
  const [logs, count] = await audit.listAndCountAdminAuditLogs(
    {},
    { take: limit, order: { created_at: "DESC" } }
  )
  res.json({ logs, count })
}
