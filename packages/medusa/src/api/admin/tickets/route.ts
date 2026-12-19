import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../lib/admin"

// Operator ticket queue: all tickets with optional status/requester filters.
// Support is the ticket role; ops and admin see everything too.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support"]))) return

  const support = req.scope.resolve("support") as any
  const filters: Record<string, unknown> = {}
  const status = String(req.query.status ?? "").trim()
  const requesterType = String(req.query.requester_type ?? "").trim()
  if (status) filters.status = status
  if (requesterType) filters.requester_type = requesterType

  const [tickets, count] = await support.listAndCountSupportTickets(
    filters,
    { order: { last_message_at: "DESC" }, take: Math.min(Number(req.query.limit) || 100, 200) }
  )
  res.json({ tickets, count })
}
