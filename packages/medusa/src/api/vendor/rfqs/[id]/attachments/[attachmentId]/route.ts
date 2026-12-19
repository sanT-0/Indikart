import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { canReadAttachment } from "../../../../../../lib/rfq-access"

// Private RFQ attachment download for a vendor whose products are on the RFQ.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const rfqService = req.scope.resolve("rfq") as any
  const items = await rfqService.listRfqItems({ rfq_id: req.params.id })
  const allowed = (items as any[]).some((item) => item.vendor_id === vendorId)
  if (!allowed) {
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
