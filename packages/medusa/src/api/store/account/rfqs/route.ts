import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Signed-in buyer's RFQ list (own requests only).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }
  const rfqService = req.scope.resolve("rfq") as any
  const rfqs = (await rfqService.listRfqs(
    { customer_id: customerId },
    { order: { created_at: "DESC" }, take: 100 }
  )) as any[]
  const ids = rfqs.map((r) => r.id)
  const [items, quotations] = ids.length
    ? await Promise.all([
        rfqService.listRfqItems({ rfq_id: { $in: ids } }),
        rfqService.listQuotations({ rfq_id: { $in: ids } }, { order: { version: "DESC" } }),
      ])
    : [[], []]
  const itemsByRfq = new Map<string, any[]>()
  for (const item of items as any[]) {
    const bucket = itemsByRfq.get(item.rfq_id) ?? []
    bucket.push(item)
    itemsByRfq.set(item.rfq_id, bucket)
  }
  const latestQuote = new Map<string, any>()
  for (const quote of (quotations as any[]).sort((a, b) => Number(b.version) - Number(a.version))) {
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
        target_currency: rfq.target_currency,
        incoterms: rfq.incoterms,
        converted_order_id: rfq.converted_order_id ?? null,
        item_count: (itemsByRfq.get(rfq.id) ?? []).length,
        items: (itemsByRfq.get(rfq.id) ?? []).map((i) => ({
          title: i.title,
          quantity: i.quantity,
          unit_code: i.unit_code,
        })),
        latest_quotation: quote
          ? {
              id: quote.id,
              version: quote.version,
              status: quote.status,
              total_inr: quote.total_inr,
              display_currency: quote.display_currency,
              fx_rate_to_inr: quote.fx_rate_to_inr,
              valid_until: quote.valid_until,
            }
          : null,
      }
    }),
  })
}
