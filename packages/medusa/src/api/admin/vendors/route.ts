import { ADMIN_ROLES, requireAdminRole } from "../../../lib/admin"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support"]))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any

  const status = req.query.status as string | undefined
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)

  const filters: Record<string, any> = {}
  if (status) filters.kyc_status = status

  const [vendors, count] = await vendorService.listAndCountVendors(filters, { take: limit, skip: offset })

  const vendorIds = vendors.map((v: any) => v.id)

  // Get product counts per vendor
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "vendor.id"],
    filters: { vendor: { id: vendorIds } },
  })
  const productCounts = new Map<string, number>()
  for (const p of products as any[]) {
    productCounts.set(p.vendor.id, (productCounts.get(p.vendor.id) ?? 0) + 1)
  }

  // Get order counts per vendor
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "items.product_id"],
    filters: { items: { product_id: [] } }, // We'll filter in memory
  })
  const vendorProductIds = new Map<string, string[]>()
  for (const p of products as any[]) {
    if (!vendorProductIds.has(p.vendor.id)) vendorProductIds.set(p.vendor.id, [])
    vendorProductIds.get(p.vendor.id)!.push(p.id)
  }

  const orderCounts = new Map<string, number>()
  for (const v of vendors) {
    const pids = vendorProductIds.get(v.id) ?? []
    if (!pids.length) continue
    let count = 0
    for (const o of orders as any[]) {
      for (const item of o.items ?? []) {
        if (pids.includes(item.product_id)) {
          count++
          break
        }
      }
    }
    orderCounts.set(v.id, count)
  }

  const result = vendors.map((v: any) => ({
    id: v.id,
    company_name: v.company_name,
    kyc_status: v.kyc_status,
    commission_rate: v.commission_rate,
    payout_schedule: v.payout_schedule,
    fulfillment_type: v.fulfillment_type,
    created_at: v.created_at,
    products_count: productCounts.get(v.id) ?? 0,
    orders_count: orderCounts.get(v.id) ?? 0,
  }))

  res.json({ vendors: result, count, offset, limit })
}