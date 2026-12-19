import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadRfqDetail } from "../../../../lib/rfq-service"

// Vendor RFQ detail, restricted to RFQs that include this vendor's products.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const detail = await loadRfqDetail(req.scope, req.params.id)
  if (!detail) {
    res.status(404).json({ message: "RFQ not found." })
    return
  }
  // Vendors only ever see their own items, quotes and attachments on an RFQ.
  const ownItems = detail.items.filter(
    (item: any) =>
      item.vendor_id === vendorId ||
      (!item.vendor_id && detail.rfq.assigned_vendor_id === vendorId)
  )
  const ownQuotes = detail.quotations.filter(
    (quote: any) =>
      quote.vendor_id === vendorId ||
      (!quote.vendor_id && detail.rfq.assigned_vendor_id === vendorId)
  )
  const ownQuoteIds = new Set(ownQuotes.map((quote: any) => quote.id))
  const ownEvents = detail.events.filter(
    (event: any) => !event.quotation_id || ownQuoteIds.has(event.quotation_id)
  )
  if (!ownItems.length && detail.rfq.assigned_vendor_id !== vendorId) {
    res.status(404).json({ message: "RFQ not found." })
    return
  }
  res.json({
    ...detail,
    items: ownItems,
    quotations: ownQuotes,
    events: ownEvents,
  })
}
