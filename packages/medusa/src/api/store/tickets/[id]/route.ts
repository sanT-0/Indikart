import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { retrieveTicketForRequester } from "../../../../lib/support-tickets"

// One buyer ticket with its message thread.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const result = await retrieveTicketForRequester(req.scope, req.params.id, {
    type: "customer",
    id: customerId,
    email: String((req as any).auth_context?.email ?? ""),
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.json(result)
}
