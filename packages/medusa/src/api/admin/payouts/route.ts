import { ADMIN_ROLES, requireAdminRole } from "../../../lib/admin"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "finance"]))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const payoutService = req.scope.resolve("payout") as any
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)
  const [payouts, count] = await payoutService.listAndCountVendorPayouts(
    {},
    { take: limit, skip: offset, order: { created_at: "DESC" } }
  )
  const { data: vendors } = await query.graph({
    entity: "vendor",
    fields: ["id", "company_name"],
  })
  const vendorName = new Map((vendors as any[]).map((v) => [v.id, v.company_name]))

  res.json({
    payouts: payouts.map((p: any) => ({ ...p, vendor_name: vendorName.get(p.vendor_id) ?? null })),
    count,
    offset,
    limit,
  })
}
