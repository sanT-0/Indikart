import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Buyer notifications centre: the customer's own notification_outbox rows,
// newest first. Customer auth comes from the /store/account matcher.
// The outbox is the source of truth — sent rows include the mailer log line
// in dev and real deliveries via Resend in production.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const email = String((req as any).auth_context?.email ?? "").trim().toLowerCase()
  const rfqService = req.scope.resolve("rfq") as any
  const rows = (await rfqService.listNotificationOutboxes({
    recipient_type: "customer",
    recipient_id: customerId,
  })) as any[]

  // Also surface rows addressed to this customer's checkout email, which
  // guest-checkout buyers may not have a customer record for yet.
  const byEmail = email
    ? (await rfqService.listNotificationOutboxes({
        recipient_type: "customer",
        recipient_email: email,
      })) as any[]
    : []

  const merged = new Map<string, any>()
  for (const row of [...rows, ...byEmail]) merged.set(row.id, row)
  const list = [...merged.values()].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  res.json({
    notifications: list.map((row) => ({
      id: row.id,
      template: row.template,
      subject: row.subject,
      status: row.status,
      sent_at: row.sent_at,
      error: row.error,
      created_at: row.created_at,
    })),
  })
}
