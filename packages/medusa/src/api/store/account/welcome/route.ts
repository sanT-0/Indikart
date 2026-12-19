import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { queueOrderNotification } from "../../../../lib/business-models"

// Queues the buyer welcome email after registration. Called by the storefront
// register proxy once the customer record exists; customer auth comes from the
// /store/account matcher. queueOutbox dedupes per template + customer, so
// repeat calls are harmless.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const email = (req as any).auth_context?.email
    ?? String((req.body as any)?.email ?? "").trim().toLowerCase()
  if (!email || !email.includes("@")) {
    res.status(400).json({ message: "A valid email is required." })
    return
  }

  await queueOrderNotification(req.scope, {
    template: "buyer.registered",
    recipient_type: "buyer",
    recipient_id: customerId,
    recipient_email: email,
    subject: "Welcome to Indikartz",
    payload: { customer_id: customerId },
    entity_type: "customer",
    entity_id: customerId,
  })
  res.json({ ok: true })
}
