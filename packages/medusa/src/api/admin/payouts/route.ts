import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const payoutService = req.scope.resolve("payout") as any
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)
  const [payouts, count] = await payoutService.listAndCountVendorPayouts(
    {},
    { take: limit, skip: offset, order: { created_at: "DESC" } }
  )
  res.json({ payouts, count, offset, limit })
}
