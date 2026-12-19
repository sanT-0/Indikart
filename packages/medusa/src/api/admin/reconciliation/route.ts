import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../lib/admin"
import { buildFinanceReconciliation } from "../../../lib/finance-reconciliation"

// Finance reconciliation for admin/finance: payment vs order totals, refund
// status/provider refs, payout ledger sums, applied clawback adjustments and
// unmatched webhook events. Read-only.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "finance"]))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = req.scope.resolve("order_extension") as any
  const payoutService = req.scope.resolve("payout") as any
  const vendorService = req.scope.resolve("vendor") as any

  const [paymentRecords, refunds, payouts, ledgers, adjustments, webhookEvents, vendors, ordersResult] =
    await Promise.all([
      ext.listPaymentRecords({}, { take: 10000 }),
      ext.listOrderRefunds({}, { take: 10000 }),
      payoutService.listVendorPayouts({}, { take: 5000 }),
      payoutService.listPayoutLedgers({}, { take: 20000 }),
      payoutService.listSettlementAdjustments({}, { take: 10000 }),
      ext.listPaymentWebhookEvents({}, { order: { created_at: "DESC" }, take: 1000 }),
      vendorService.listVendors({}, { take: 1000 }),
      query.graph({
        entity: "order",
        fields: ["id", "display_id", "total", "currency_code"],
      }),
    ])

  const report = buildFinanceReconciliation({
    orders: (ordersResult as any)?.data ?? [],
    paymentRecords,
    refunds,
    payouts,
    ledgers,
    adjustments,
    webhookEvents,
    vendors,
  })

  res.json({ generated_at: new Date().toISOString(), ...report })
}
