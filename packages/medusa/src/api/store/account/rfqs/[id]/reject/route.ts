import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { cleanText, rejectQuotation } from "../../../../../../lib/rfq-service"

// Buyer declines an active quotation; RFQ stays open for a revised offer.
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
  const result = await rejectQuotation(req.scope, {
    rfqId: req.params.id,
    quotationId,
    reason: cleanText(body.reason, 1000) || null,
    customerId,
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.json({ quotation: result.quotation })
}
