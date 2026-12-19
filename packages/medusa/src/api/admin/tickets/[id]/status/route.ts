import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { parseTicketStatus } from "../../../../../lib/support-tickets"

// Operator close/reopen: status must be open or closed (answered is set by
// replies; this route handles the explicit transitions).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "support"])
  if (!actor) return

  const support = req.scope.resolve("support") as any
  const rows = (await support.listSupportTickets({ id: req.params.id })) as any[]
  const ticket = rows[0]
  if (!ticket) {
    res.status(404).json({ message: "Ticket not found." })
    return
  }

  const parsed = parseTicketStatus((req.body as any)?.status)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  if (parsed.status === "answered") {
    res.status(400).json({ message: "Replies set answered automatically; close or reopen here." })
    return
  }

  const updated = await support.updateSupportTickets({ id: ticket.id, status: parsed.status })
  await writeAudit(req, actor, {
    action: `support_ticket.${parsed.status}`,
    entity: "support_ticket",
    entity_id: ticket.id,
    details: { number: ticket.number, before: ticket.status, after: parsed.status },
  })
  res.json({ ticket: updated })
}
