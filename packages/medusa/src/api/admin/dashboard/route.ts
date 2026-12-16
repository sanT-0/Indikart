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
  const payoutService = req.scope.resolve("payout") as any

  // Stats
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "status", "created_at", "currency_code", "total", "email", "items.title", "items.quantity", "items.total"],
  })
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const ordersToday = (orders as any[]).filter((o) => new Date(o.created_at) >= today)
  const revenueToday = ordersToday.reduce((sum: number, o: any) => sum + Number(o.total ?? 0), 0)

  const { data: vendors } = await query.graph({
    entity: "vendor",
    fields: ["id", "company_name", "kyc_status", "commission_rate", "payout_schedule", "fulfillment_type", "created_at"],
  })
  const activeVendors = vendors.filter((v: any) => v.kyc_status === "verified").length

  const allPayouts = await payoutService.listVendorPayouts({ status: "pending" }, { take: 1000 })
  const pendingPayouts = allPayouts.reduce((sum: number, p: any) => sum + Number(p.net_amount ?? 0), 0)

  // Recent orders (last 5)
  const recentOrders = (orders as any[])
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)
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
    }))

  // Recent vendors (last 5)
  const recentVendors = (vendors as any[])
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)
    .map((v) => ({
      id: v.id,
      company_name: v.company_name,
      kyc_status: v.kyc_status,
      commission_rate: v.commission_rate,
      payout_schedule: v.payout_schedule,
      fulfillment_type: v.fulfillment_type,
      created_at: v.created_at,
      products_count: 0, // Would need a join to count
      orders_count: 0,
    }))

  // Pending payouts
  const pending = allPayouts.map((p: any) => ({
    id: p.id,
    vendor_id: p.vendor_id,
    vendor_name: p.vendor?.company_name ?? "Unknown",
    gross_amount: p.gross_amount,
    commission_amount: p.commission_amount,
    tds_amount: p.tds_amount,
    net_amount: p.net_amount,
    period_start: p.period_start,
    period_end: p.period_end,
    status: p.status,
  }))

  res.json({
    stats: {
      revenue_today: revenueToday,
      orders_today: ordersToday.length,
      active_vendors: activeVendors,
      pending_payouts: pendingPayouts,
    },
    recent_orders: recentOrders,
    recent_vendors: recentVendors,
    pending_payouts: pending,
  })
}