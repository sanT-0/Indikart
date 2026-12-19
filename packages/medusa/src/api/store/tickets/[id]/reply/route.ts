import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { parseReplyInput, replyToTicketAsRequester } from "../../../../../lib/support-tickets"

// Buyer reply on their own ticket (reopens answered tickets).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const parsed = parseReplyInput((req.body ?? {}) as Record<string, unknown>)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const result = await replyToTicketAsRequester(
    req.scope,
    req.params.id,
    { type: "customer", id: customerId, email: String((req as any).auth_context?.email ?? "") },
    parsed.body
  )
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.json({ ticket: result.ticket, message: result.message })
}
