import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Vendor RFQ inbox: RFQs containing this vendor's products.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const rfqService = req.scope.resolve("rfq") as any
  const ownItems = (await rfqService.listRfqItems({ vendor_id: vendorId })) as any[]
  const rfqIds = Array.from(new Set(ownItems.map((i) => i.rfq_id)))
  if (!rfqIds.length) {
    res.json({ rfqs: [] })
    return
  }
  const rfqs = (await rfqService.listRfqs(
    { id: { $in: rfqIds } },
    { order: { created_at: "DESC" }, take: 100 }
  )) as any[]
  const [items, quotations] = await Promise.all([
    rfqService.listRfqItems({ rfq_id: { $in: rfqIds } }),
    rfqService.listQuotations({ rfq_id: { $in: rfqIds } }, { order: { version: "DESC" } }),
  ])
  const ownItemIds = new Set(ownItems.map((i) => i.id))
  const itemsByRfq = new Map<string, any[]>()
  for (const item of items as any[]) {
    if (!ownItemIds.has(item.id)) continue
    const bucket = itemsByRfq.get(item.rfq_id) ?? []
    bucket.push(item)
    itemsByRfq.set(item.rfq_id, bucket)
  }
  const latestQuote = new Map<string, any>()
  for (const quote of (quotations as any[]).sort((a, b) => Number(b.version) - Number(a.version))) {
    if (quote.vendor_id && quote.vendor_id !== vendorId) continue
    if (!latestQuote.has(quote.rfq_id)) latestQuote.set(quote.rfq_id, quote)
  }

  res.json({
    rfqs: rfqs.map((rfq) => {
      const quote = latestQuote.get(rfq.id) ?? null
      return {
        id: rfq.id,
        number: rfq.number,
        status: rfq.status,
        created_at: rfq.created_at,
        destination_country: rfq.destination_country,
        destination_city: rfq.destination_city,
        target_currency: rfq.target_currency,
        incoterms: rfq.incoterms,
        contact_email: rfq.contact_email,
        company_name: rfq.company_name,
        notes: rfq.notes,
        converted_order_id: rfq.converted_order_id ?? null,
        items: (itemsByRfq.get(rfq.id) ?? []).map((i) => ({
          id: i.id,
          product_id: i.product_id,
          variant_id: i.variant_id,
          title: i.title,
          quantity: i.quantity,
          unit_code: i.unit_code,
          retail_price: i.retail_price,
        })),
        latest_quotation: quote
          ? {
              id: quote.id,
              version: quote.version,
              status: quote.status,
              total_inr: quote.total_inr,
              valid_until: quote.valid_until,
            }
          : null,
      }
    }),
  })
}
