import { model } from "@medusajs/utils"

// Phase 8 support tickets: buyers, vendors and suppliers raise tickets;
// operators reply and close. Messages are append-only per ticket.
export const TICKET_STATUSES = ["open", "answered", "closed"] as const
export const TICKET_REQUESTER_TYPES = ["customer", "vendor", "supplier"] as const
export const TICKET_SENDER_TYPES = ["customer", "vendor", "supplier", "user"] as const

export const SupportTicket = model.define("support_ticket", {
  id: model.id({ prefix: "stick" }).primaryKey(),
  number: model.text().unique(),
  subject: model.text(),
  status: model.text().default("open"),
  requester_type: model.text(),
  requester_id: model.text(),
  requester_email: model.text(),
  order_id: model.text().nullable(),
  assigned_to: model.text().nullable(),
  last_message_at: model.dateTime().nullable(),
})

export const SupportTicketMessage = model.define("support_ticket_message", {
  id: model.id({ prefix: "stmess" }).primaryKey(),
  ticket_id: model.text(),
  sender_type: model.text(),
  sender_id: model.text().nullable(),
  sender_email: model.text(),
  body: model.text(),
})
