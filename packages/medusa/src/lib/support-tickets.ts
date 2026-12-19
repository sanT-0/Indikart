// Support ticket helpers (Phase 8): TCK-YYYY-NNNN numbering and input
// validation shared by the store, vendor and admin routes.

export const TICKET_STATUSES = ["open", "answered", "closed"] as const

const clean = (value: unknown, max: number): string => String(value ?? "").trim().slice(0, max)

export function ticketNumberYear(now: Date = new Date()): number {
  return now.getUTCFullYear()
}

export function formatTicketNumber(seq: number, year: number): string {
  return `TCK-${year}-${String(seq).padStart(4, "0")}`
}

export function parseTicketSequence(numbers: string[], year: number): number {
  let max = 0
  const prefix = `TCK-${year}-`
  for (const raw of numbers) {
    const value = String(raw ?? "")
    if (!value.startsWith(prefix)) continue
    const seq = Number(value.slice(prefix.length))
    if (Number.isFinite(seq) && seq > max) max = seq
  }
  return max + 1
}

// Two simultaneous tickets can pick the same sequence; retry the loser on the
// unique-number constraint instead of returning a 500 (same pattern as RFQs).
export async function createTicketWithNumber(scope: any, data: Record<string, any>): Promise<any> {
  const support = scope.resolve("support") as any
  for (let attempt = 0; attempt < 5; attempt++) {
    const now = new Date()
    const rows = (await support.listSupportTickets({}, { take: 5000 })) as any[]
    const number = formatTicketNumber(
      parseTicketSequence(rows.map((row) => String(row.number ?? "")), ticketNumberYear(now)),
      ticketNumberYear(now)
    )
    try {
      return await support.createSupportTickets({ ...data, number })
    } catch (error: any) {
      const message = String(error?.message ?? "")
      if (!/number|duplicate|unique/i.test(message)) throw error
    }
  }
  throw new Error("Could not allocate a ticket number; try again.")
}

export function parseTicketInput(
  raw: Record<string, unknown>
): { ok: true; input: { subject: string; body: string; order_id: string | null } } | { ok: false; error: string } {
  const subject = clean(raw.subject, 200)
  const body = clean(raw.body, 5000)
  if (subject.length < 3) return { ok: false, error: "Subject must be at least 3 characters." }
  if (body.length < 5) return { ok: false, error: "Please describe your issue (at least 5 characters)." }
  const orderId = clean(raw.order_id, 80)
  return { ok: true, input: { subject, body, order_id: orderId || null } }
}

export function parseReplyInput(raw: Record<string, unknown>): { ok: true; body: string } | { ok: false; error: string } {
  const body = clean(raw.body, 5000)
  if (body.length < 1) return { ok: false, error: "Reply cannot be empty." }
  return { ok: true, body }
}

export function parseTicketStatus(raw: unknown): { ok: true; status: string } | { ok: false; error: string } {
  const status = String(raw ?? "").trim().toLowerCase()
  if (!(TICKET_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, error: "Status must be open, answered or closed." }
  }
  return { ok: true, status }
}

// ---------------------------------------------------------------------------
// Shared requester-side operations (store + vendor ticket routes).
// ---------------------------------------------------------------------------

export interface TicketRequester {
  type: "customer" | "vendor" | "supplier"
  id: string
  email: string
}

export async function createTicketForRequester(
  scope: any,
  requester: TicketRequester,
  input: { subject: string; body: string; order_id?: string | null }
): Promise<{ ok: true; ticket: any; message: any } | { ok: false; status: number; error: string }> {
  const support = scope.resolve("support") as any
  const now = new Date()
  const ticket = await createTicketWithNumber(scope, {
    subject: input.subject,
    status: "open",
    requester_type: requester.type,
    requester_id: requester.id,
    requester_email: requester.email,
    order_id: input.order_id ?? null,
    last_message_at: now,
  })
  const message = await support.createSupportTicketMessages({
    ticket_id: ticket.id,
    sender_type: requester.type,
    sender_id: requester.id,
    sender_email: requester.email,
    body: input.body,
  })
  return { ok: true, ticket, message }
}

export async function listTicketsForRequester(scope: any, requester: TicketRequester): Promise<any[]> {
  const support = scope.resolve("support") as any
  return (await support.listSupportTickets(
    { requester_type: requester.type, requester_id: requester.id },
    { order: { created_at: "DESC" }, take: 100 }
  )) as any[]
}

export async function retrieveTicketForRequester(
  scope: any,
  ticketId: string,
  requester: TicketRequester
): Promise<{ ok: true; ticket: any; messages: any[] } | { ok: false; status: number; error: string }> {
  const support = scope.resolve("support") as any
  const rows = (await support.listSupportTickets({
    id: ticketId,
    requester_type: requester.type,
    requester_id: requester.id,
  })) as any[]
  const ticket = rows[0]
  if (!ticket) return { ok: false, status: 404, error: "Ticket not found." }
  const messages = (await support.listSupportTicketMessages(
    { ticket_id: ticket.id },
    { order: { created_at: "ASC" } }
  )) as any[]
  return { ok: true, ticket, messages }
}

export async function replyToTicketAsRequester(
  scope: any,
  ticketId: string,
  requester: TicketRequester,
  body: string
): Promise<{ ok: true; ticket: any; message: any } | { ok: false; status: number; error: string }> {
  const owned = await retrieveTicketForRequester(scope, ticketId, requester)
  if (!owned.ok) return owned
  if (owned.ticket.status === "closed") {
    return { ok: false, status: 409, error: "This ticket is closed. Open a new one if you need more help." }
  }
  const support = scope.resolve("support") as any
  const message = await support.createSupportTicketMessages({
    ticket_id: owned.ticket.id,
    sender_type: requester.type,
    sender_id: requester.id,
    sender_email: requester.email,
    body,
  })
  const ticket = await support.updateSupportTickets({
    id: owned.ticket.id,
    status: "open",
    last_message_at: new Date(),
  })
  return { ok: true, ticket, message }
}
