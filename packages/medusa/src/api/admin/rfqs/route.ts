import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { ADMIN_ROLES, requireAdminRole } from "../../../lib/admin"

// Admin RFQ desk: all RFQs with items, latest quotation and assignment info.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return
  const rfqService = req.scope.resolve("rfq") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const status = String((req.query.status as string | undefined) ?? "").trim()
  const limit = Math.min(Number(req.query.limit) || 100, 200)
  const filters: Record<string, any> = {}
  if (status) filters.status = status
  const rfqs = (await rfqService.listRfqs(filters, {
    order: { created_at: "DESC" },
    take: limit,
  })) as any[]
  const ids = rfqs.map((r) => r.id)
  const [items, quotations] = ids.length
    ? await Promise.all([
        rfqService.listRfqItems({ rfq_id: { $in: ids } }),
        rfqService.listQuotations({ rfq_id: { $in: ids } }, { order: { version: "DESC" } }),
      ])
    : [[], []]
  const vendorIds = Array.from(
    new Set(
      [
        ...rfqs.map((r) => r.assigned_vendor_id),
        ...(quotations as any[]).map((q) => q.vendor_id),
        ...(items as any[]).map((i) => i.vendor_id),
      ].filter(Boolean)
    )
  ) as string[]
  const vendorNames = new Map<string, string>()
  if (vendorIds.length) {
    const { data: vendors } = await query.graph({
      entity: "vendor",
      fields: ["id", "company_name"],
      filters: { id: { $in: vendorIds } },
    })
    for (const v of vendors as any[]) vendorNames.set(v.id, v.company_name)
  }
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
        contact_email: rfq.contact_email,
        company_name: rfq.company_name,
        contact_name: rfq.contact_name,
        buyer_type: rfq.buyer_type,
        destination_country: rfq.destination_country,
        target_currency: rfq.target_currency,
        incoterms: rfq.incoterms,
        path_reason: rfq.path_reason,
        assigned_vendor_id: rfq.assigned_vendor_id,
        assigned_vendor_name: rfq.assigned_vendor_id
          ? vendorNames.get(rfq.assigned_vendor_id) ?? null
          : null,
        assigned_user_id: rfq.assigned_user_id,
        converted_order_id: rfq.converted_order_id ?? null,
        items: (itemsByRfq.get(rfq.id) ?? []).map((i) => ({
          id: i.id,
          title: i.title,
          quantity: i.quantity,
          unit_code: i.unit_code,
          vendor_id: i.vendor_id,
          vendor_name: i.vendor_id ? vendorNames.get(i.vendor_id) ?? null : null,
        })),
        latest_quotation: quote
          ? {
              id: quote.id,
              version: quote.version,
              status: quote.status,
              total_inr: quote.total_inr,
              display_currency: quote.display_currency,
              vendor_id: quote.vendor_id,
              vendor_name: quote.vendor_id ? vendorNames.get(quote.vendor_id) ?? null : null,
              valid_until: quote.valid_until,
            }
          : null,
      }
    }),
    count: rfqs.length,
  })
}
