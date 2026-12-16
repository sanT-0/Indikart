import { ADMIN_ROLES, requireAdminRole } from "../../../lib/admin"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// query.graph on orders returns unit_price/quantity but not line totals.
const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any

  const status = req.query.status as string | undefined
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)

  const filters: Record<string, any> = {}
  if (status) filters.status = status

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "currency_code",
      "total",
      "email",
      "items.id",
      "items.title",
      "items.quantity",
      "items.total",
    ],
    filters,
  })

  const orders = (data as any[])
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(offset, offset + limit)
    .map((o) => ({
      id: o.id,
      display_id: o.display_id,
      status: o.status,
      created_at: o.created_at,
      currency_code: o.currency_code,
      total: o.total,
      email: o.email,
      items: (o.items ?? []).map((item: any) => ({
        title: item.title,
        quantity: item.quantity,
        total: lineTotal(item),
      })),
      shipments: [] as any[],
    }))

  // Shipments are per vendor, so annotate the page's orders with who shipped what.
  const shipments = await vendorService.listVendorShipments({}, { take: 1000 })
  const { data: vendors } = await query.graph({
    entity: "vendor",
    fields: ["id", "company_name"],
  })
  const vendorName = new Map((vendors as any[]).map((v) => [v.id, v.company_name]))

  for (const order of orders) {
    order.shipments = shipments
      .filter((s: any) => s.order_id === order.id)
      .map((s: any) => ({
        vendor_name: vendorName.get(s.vendor_id) ?? "Unknown vendor",
        carrier: s.carrier,
        tracking_number: s.tracking_number,
        tracking_url: s.tracking_url,
        status: s.status,
        shipped_at: s.shipped_at,
      }))
  }

  res.json({ orders, count: data.length, offset, limit })
}