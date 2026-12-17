import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import {
  bigFields,
  numVal,
  queueOrderNotification,
  recomputeMerchantFinance,
  writeModelAudit,
  writeOrderStatus,
} from "../../../../../lib/business-models"
import { getPaymentProvider } from "../../../../../lib/payment-providers"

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
  const amount = numVal(refund.amount)
  const adjustments: any[] = []

  // Provider refund (Phase 7): explicit finance entry wins; otherwise try the
  // order's payment provider driver. Unconfigured providers (Stripe/Razorpay
  // without keys) fall back to a manual record with a warning.
  let provider = cleanText(body.provider, 80)
  let providerRef = cleanText(body.provider_refund_ref, 200)
  let providerWarning: string | null = null
  if (!provider) {
    const records = (await ext.listPaymentRecords(
      { order_id: refund.order_id },
      { order: { created_at: "DESC" }, take: 1 }
    )) as any[]
    const record = records[0]
    const providerName = record?.provider ?? "manual"
    try {
      const driver = getPaymentProvider(providerName)
      const result = await driver.refund({
        provider: providerName,
        provider_reference: record?.provider_reference ?? "",
        amount,
        currency_code: refund.currency_code,
        reason: refund.reason,
      })
      provider = result.provider
      providerRef = result.provider_refund_ref
    } catch (err: any) {
      provider = "manual"
      providerWarning = String(err?.message ?? err)
    }
  }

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

  // Buyer refund email (Phase 7 outbox); deduped per order + template.
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "display_id", "email"],
      filters: { id: refund.order_id },
    })
    const order = (data as any[])[0]
    if (order?.email) {
      await queueOrderNotification(req.scope, {
        template: "order.refund_processed",
        recipient_type: "buyer",
        recipient_email: order.email,
        subject: `Refund processed for order #${order.display_id ?? order.id}`,
        payload: { order_id: order.id, display_id: order.display_id, amount, currency_code: refund.currency_code, reason: refund.reason },
        entity_type: "order",
        entity_id: refund.order_id,
      })
    }
  } catch {
    // Email queuing must never block refund processing.
  }
  await writeModelAudit(req.scope, actor, {
    action: "refund.process",
    order_id: refund.order_id,
    details: {
      refund_id: refund.id,
      amount,
      business_model: refund.business_model,
      provider,
      provider_refund_ref: providerRef,
      provider_warning: providerWarning,
      settlement_adjustments: adjustments.length,
    },
  })

  res.json({
    refund: { ...updated, amount: numVal(updated.amount) },
    provider_warning: providerWarning,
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
