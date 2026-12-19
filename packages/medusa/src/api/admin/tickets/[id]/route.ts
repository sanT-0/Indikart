import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../lib/admin"

// One ticket with its full message thread.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support"]))) return

  const support = req.scope.resolve("support") as any
  const rows = (await support.listSupportTickets({ id: req.params.id })) as any[]
  const ticket = rows[0]
  if (!ticket) {
    res.status(404).json({ message: "Ticket not found." })
    return
  }
  const messages = (await support.listSupportTicketMessages(
    { ticket_id: ticket.id },
    { order: { created_at: "ASC" } }
  )) as any[]
  res.json({ ticket, messages })
}
