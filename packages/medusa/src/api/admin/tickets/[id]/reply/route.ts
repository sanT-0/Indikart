import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { parseReplyInput } from "../../../../../lib/support-tickets"

// Operator reply: appends the message, marks the ticket answered and records
// the assignee.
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

  const parsed = parseReplyInput((req.body ?? {}) as Record<string, unknown>)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }

  const message = await support.createSupportTicketMessages({
    ticket_id: ticket.id,
    sender_type: "user",
    sender_id: actor.id,
    sender_email: actor.email,
    body: parsed.body,
  })
  const updated = await support.updateSupportTickets({
    id: ticket.id,
    status: "answered",
    assigned_to: actor.email,
    last_message_at: new Date(),
  })

  await writeAudit(req, actor, {
    action: "support_ticket.reply",
    entity: "support_ticket",
    entity_id: ticket.id,
    details: { number: ticket.number, requester: ticket.requester_email },
  })
  res.json({ ticket: updated, message })
}
