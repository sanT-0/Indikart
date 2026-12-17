import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import {
  bigFields,
  numVal,
  recomputeMerchantFinance,
  writeModelAudit,
  writeOrderStatus,
} from "../../../../../lib/business-models"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const id = req.params.id
  const body = (req.body ?? {}) as Record<string, any>
  const ext = req.scope.resolve("order_extension") as any
  const payoutService = req.scope.resolve("payout") as any

  const refund = await ext.retrieveOrderRefund(id).catch(() => null)
  if (!refund) {
    res.status(404).json({ message: "Refund not found." })
    return
  }
  if (!["approved", "processing"].includes(refund.status)) {
    res.status(409).json({ message: "Refund must be approved before it can be processed." })
    return
  }

  const now = new Date()
  const provider = cleanText(body.provider, 80) ?? "manual"
  const providerRef = cleanText(body.provider_refund_ref, 200)
  const amount = numVal(refund.amount)
  const adjustments: any[] = []

  if (refund.business_model === "marketplace") {
    const ledger = (await payoutService.listPayoutLedgers({ order_id: refund.order_id })) as any[]
    const active = ledger.filter((row) => row.status !== "reversed")
    const totalSale = active.reduce((sum, row) => sum + numVal(row.sale_amount), 0)
    if (active.length && totalSale > 0) {
      const ratio = Math.min(1, amount / totalSale)
      for (const row of active) {
        const sale = numVal(row.sale_amount)
        const commission = numVal(row.commission_amount)
        const tds = numVal(row.tds_amount)
        const reverseSale = Math.round(sale * ratio)
        const reverseCommission = Math.round(commission * ratio)
        const reverseTds = Math.round(tds * ratio)
        const reverseNet = reverseSale - reverseCommission - reverseTds
        const adjustment = await payoutService.createSettlementAdjustments({
          vendor_id: row.vendor_id,
          payout_id: row.payout_id || null,
          order_id: refund.order_id,
          refund_id: refund.id,
          ...bigFields("amount", -reverseNet),
          reason: `Refund ${refund.id}: ${refund.reason}`,
          created_by: actor.id,
        })
        adjustments.push({ ...adjustment, amount: numVal(adjustment.amount) })
        if (ratio >= 1 || refund.kind === "full") {
          await payoutService.updatePayoutLedgers({ id: row.id, status: "reversed", refund_id: refund.id })
        } else {
          await payoutService.updatePayoutLedgers({ id: row.id, refund_id: refund.id })
        }
      }
    }
  }

  const updated = await ext.updateOrderRefunds({
    id,
    status: "processed",
    processed_at: now,
    provider,
    provider_refund_ref: providerRef,
  })

  let merchantFinance = null
  if (refund.business_model === "merchant_exporter") {
    merchantFinance = await recomputeMerchantFinance(req.scope, refund.order_id)
  }

  await writeOrderStatus(req.scope, {
    order_id: refund.order_id,
    scope: "payment",
    status: "refund_processed",
    note: `${refund.kind} refund ${amount} processed via ${provider}`,
    changed_by: actor.email,
  })
  await writeModelAudit(req.scope, actor, {
    action: "refund.process",
    order_id: refund.order_id,
    details: {
      refund_id: refund.id,
      amount,
      business_model: refund.business_model,
      provider,
      provider_refund_ref: providerRef,
      settlement_adjustments: adjustments.length,
    },
  })

  res.json({
    refund: { ...updated, amount: numVal(updated.amount) },
    settlement_adjustments: adjustments,
    merchant_finance: merchantFinance
      ? {
          gross_margin: numVal(merchantFinance.gross_margin),
          refunds: numVal(merchantFinance.refunds),
          margin_pct: merchantFinance.margin_pct,
        }
      : null,
  })
}
