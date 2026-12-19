import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createTicketForRequester, listTicketsForRequester, parseTicketInput } from "../../../lib/support-tickets"

// Buyer support tickets. Customer auth comes from the /store/tickets matcher.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const tickets = await listTicketsForRequester(req.scope, {
    type: "customer",
    id: customerId,
    email: String((req as any).auth_context?.email ?? ""),
  })
  res.json({ tickets })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const parsed = parseTicketInput((req.body ?? {}) as Record<string, unknown>)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }

  // If an order id was given, it must belong to this buyer.
  const orderId = parsed.input.order_id
  if (orderId) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id"],
      filters: { id: orderId },
    })
    const order = (data as any[])[0]
    if (!order || order.customer_id !== customerId) {
      res.status(400).json({ message: "That order does not belong to your account." })
      return
    }
  }

  const result = await createTicketForRequester(
    req.scope,
    { type: "customer", id: customerId, email: String((req as any).auth_context?.email ?? "") },
    { ...parsed.input, order_id: orderId }
  )
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.status(201).json({ ticket: result.ticket, message: result.message })
}
