import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { canReadAttachment } from "../../../../../../../lib/rfq-access"

// Private attachment download for the RFQ owner (authenticated buyer).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const rfqService = req.scope.resolve("rfq") as any
  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(req.params.id)
  } catch {
    rfq = null
  }
  if (!rfq || rfq.customer_id !== customerId) {
    res.status(404).json({ message: "Attachment not found." })
    return
  }
  const attachment = await canReadAttachment(req.scope, req.params.id, req.params.attachmentId)
  if (!attachment) {
    res.status(404).json({ message: "Attachment not found." })
    return
  }
  res.json({ attachment })
}
