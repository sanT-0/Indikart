import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadRfqDetail } from "../../../../../lib/rfq-service"

// Buyer's own RFQ detail: items, every quotation version, events, attachment metadata.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const detail = await loadRfqDetail(req.scope, req.params.id)
  if (!detail || detail.rfq.customer_id !== customerId) {
    res.status(404).json({ message: "RFQ not found." })
    return
  }
  res.json(detail)
}
