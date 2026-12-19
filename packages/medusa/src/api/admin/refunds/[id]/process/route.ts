import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import {
  numVal,
  queueRefundProcessedNotification,
  selectRefundPaymentRecord,
  settleProcessedRefund,
  writeModelAudit,
  writeOrderStatus,
} from "../../../../../lib/business-models"
import { getPaymentProvider, ProviderNotConfiguredError } from "../../../../../lib/payment-providers"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const id = req.params.id
  const body = (req.body ?? {}) as Record<string, any>
  const ext = req.scope.resolve("order_extension") as any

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

  // Provider refund (Phase 7): explicit finance entry wins; otherwise use the
  // refund's captured payment record. Unconfigured providers fall back to a
  // manual record with a warning; real provider errors never become manual.
  let provider = cleanText(body.provider, 80)
  let providerRef = cleanText(body.provider_refund_ref, 200)
  let providerWarning: string | null = null
  let providerOutcome: "processed" | "pending" | "failed" = "processed"
  if (!provider) {
    const records = (await ext.listPaymentRecords(
      { order_id: refund.order_id },
      { order: { created_at: "DESC" } }
    )) as any[]
    const selection = selectRefundPaymentRecord(records)
    if (selection.blocked) {
      res.status(409).json({ message: "No captured payment record exists for this order." })
      return
    }
    const record = selection.record
    const providerName = record?.provider ?? "manual"
    try {
      const driver = getPaymentProvider(providerName)
      const result = await driver.refund({
        provider: providerName,
        provider_reference: record?.provider_reference ?? "",
        payment_reference: record?.id ?? null,
        amount,
        currency_code: refund.currency_code,
        reason: refund.reason,
      })
      provider = result.provider
      providerRef = result.provider_refund_ref
      providerOutcome = result.status
    } catch (err: any) {
      if (err instanceof ProviderNotConfiguredError) {
        provider = "manual"
        providerWarning = String(err?.message ?? err)
        providerOutcome = "processed"
      } else {
        const message = String(err?.message ?? err)
        const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as any
        logger.error(`[refund-process] refund ${id}: ${message}`)
        res.status(502).json({
          message: "Provider refund could not be completed; refund was not marked processed.",
        })
        return
      }
    }
  }

  if (providerOutcome === "pending") {
    const updated = await ext.updateOrderRefunds({
      id,
      status: "processing",
      provider,
      provider_refund_ref: providerRef,
    })
    await writeOrderStatus(req.scope, {
      order_id: refund.order_id,
      scope: "payment",
      status: "refund_processing",
      note: `${refund.kind} refund ${amount} pending via ${provider}`,
      changed_by: actor.email,
    })
    await writeModelAudit(req.scope, actor, {
      action: "refund.process.pending",
      order_id: refund.order_id,
      details: {
        refund_id: refund.id,
        amount,
        business_model: refund.business_model,
        provider,
        provider_refund_ref: providerRef,
      },
    })
    res.json({
      refund: { ...updated, amount: numVal(updated.amount) },
      provider_warning: providerWarning,
      pending: true,
      settlement_adjustments: [],
      merchant_finance: null,
    })
    return
  }

  if (providerOutcome === "failed") {
    const updated = await ext.updateOrderRefunds({
      id,
      status: "failed",
      provider,
      provider_refund_ref: providerRef,
    })
    await writeOrderStatus(req.scope, {
      order_id: refund.order_id,
      scope: "payment",
      status: "refund_failed",
      note: `${refund.kind} refund ${amount} failed via ${provider}`,
      changed_by: actor.email,
    })
    await writeModelAudit(req.scope, actor, {
      action: "refund.process.failed",
      order_id: refund.order_id,
      details: {
        refund_id: refund.id,
        amount,
        business_model: refund.business_model,
        provider,
        provider_refund_ref: providerRef,
      },
    })
    res.status(502).json({
      message: "Provider refund failed.",
      refund: { ...updated, amount: numVal(updated.amount) },
      provider_warning: providerWarning,
    })
    return
  }

  const updated = await ext.updateOrderRefunds({
    id,
    status: "processed",
    processed_at: now,
    provider,
    provider_refund_ref: providerRef,
  })

  const { adjustments, merchantFinance } = await settleProcessedRefund(req.scope, updated)

  await writeOrderStatus(req.scope, {
    order_id: refund.order_id,
    scope: "payment",
    status: "refund_processed",
    note: `${refund.kind} refund ${amount} processed via ${provider}`,
    changed_by: actor.email,
  })
  await queueRefundProcessedNotification(req.scope, updated)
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
