import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { acceptQuotationToOrder, cleanText } from "../../../../../../lib/rfq-service"

// Buyer accepts an active quotation version; creates an order with frozen terms.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const body = (req.body ?? {}) as Record<string, any>
  const quotationId = cleanText(body.quotation_id, 100)
  if (!quotationId) {
    res.status(400).json({ message: "quotation_id is required." })
    return
  }
  const result = await acceptQuotationToOrder(req.scope, req.scope, {
    rfqId: req.params.id,
    quotationId,
    customerId,
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  const order = result.order
  res.status(201).json({
    order: {
      id: order.id,
      display_id: order.display_id,
      email: order.email,
      currency_code: order.currency_code,
      total: order.total,
    },
  })
}
