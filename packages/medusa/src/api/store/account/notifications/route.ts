import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listNotificationCentre } from "../../../../lib/notification-centre"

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
  const notifications = await listNotificationCentre(req.scope, {
    // Order/refund/payment rows are queued as "buyer"; the old centre read
    // only "customer", which hid every order notification.
    recipientTypes: ["buyer", "customer"],
    recipientIds: [customerId],
    emails: [email],
  })
  res.json({ notifications })
}
