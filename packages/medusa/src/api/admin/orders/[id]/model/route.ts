import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import { captureOrderSnapshots } from "../../../../../lib/order-snapshots"
import {
  ensureOrderBusinessModel,
  numVal,
  recomputeMerchantFinance,
  syncFinanceModel,
  validateModelChange,
  writeModelAudit,
  writeOrderStatus,
} from "../../../../../lib/business-models"

// Assign or change the business model for an order. Locked orders require a reason.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.id
  const body = (req.body ?? {}) as Record<string, unknown>
  const model = String(body.model ?? "").trim()
  const reason = cleanText(body.reason, 500)

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = req.scope.resolve("order_extension") as any
  const payoutService = req.scope.resolve("payout") as any
  const supplierService = req.scope.resolve("supplier") as any

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  if (!order) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  let [finance] = await ext.listOrderFinances({ order_id: orderId })
  if (!finance) {
    try {
      await captureOrderSnapshots(req.scope, orderId)
    } catch {
      // handled below
    }
    ;[finance] = await ext.listOrderFinances({ order_id: orderId })
  }
  if (!finance) {
    res.status(409).json({ message: "Order finance snapshot is not ready yet. Try again." })
    return
  }

  const row = await ensureOrderBusinessModel(req.scope, orderId)
  if (!row) {
    res.status(409).json({ message: "Could not resolve the order business model." })
    return
  }

  const check = validateModelChange({
    currentModel: row.model,
    locked: row.status === "locked",
    newModel: model,
    reason,
  })
  if (!check.ok) {
    res.status(400).json({ message: check.error })
    return
  }

  const previous = row.model as "marketplace" | "merchant_exporter"
  const next = model as "marketplace" | "merchant_exporter"

  if (next === "merchant_exporter") {
    const ledger = await payoutService.listPayoutLedgers({ order_id: orderId })
    const active = (ledger as any[]).filter((l) => l.status !== "reversed")
    if (active.length) {
      res.status(409).json({
        message: "This order already has marketplace commission ledger rows. Reverse them before switching to merchant-exporter.",
      })
      return
    }
  }
  if (previous === "merchant_exporter" && next === "marketplace") {
    const pos = await supplierService.listSupplierPurchaseOrders({ order_id: orderId })
    const open = (pos as any[]).filter((p) => !["draft", "cancelled", "rejected"].includes(p.status))
    if (open.length) {
      res.status(409).json({
        message: "Cancel open supplier purchase orders before switching this order to marketplace.",
      })
      return
    }
    const existingMof = await ext.listMerchantOrderFinances({ order_id: orderId })
    if (existingMof.length) {
      await ext.deleteMerchantOrderFinances((existingMof as any[]).map((m) => m.id))
    }
  }

  const now = new Date()
  const updated = await ext.updateOrderBusinessModels({
    id: row.id,
    model: next,
    previous_model: previous,
    change_reason: reason ?? null,
    assigned_by: row.assigned_by ?? actor.id,
    assigned_at: row.assigned_at ?? now,
    // A locked order stays locked after an audited, reason-backed model change.
    status: row.status,
  })

  await ext.createOrderModelHistories({
    order_id: orderId,
    from_model: previous,
    to_model: next,
    reason: reason ?? "",
    changed_by: actor.id,
    changed_email: actor.email,
    changed_at: now,
  })

  const updatedFinance = await syncFinanceModel(req.scope, orderId, next)
  let merchantFinance = null
  if (next === "merchant_exporter") {
    merchantFinance = await recomputeMerchantFinance(req.scope, orderId)
  } else {
    // ensure newly marketplace orders get vendor acceptance rows + outbox.
    await ensureOrderBusinessModel(req.scope, orderId)
  }

  await writeOrderStatus(req.scope, {
    order_id: orderId,
    scope: "order",
    status: `model:${next}`,
    note: reason || `Business model set to ${next}`,
    changed_by: actor.email,
  })

  const action = row.status === "locked" || row.previous_model ? "order.model.change" : "order.model.assign"
  await writeModelAudit(req.scope, actor, {
    action,
    order_id: orderId,
    details: {
      from_model: previous,
      to_model: next,
      reason: reason ?? null,
      locked: row.status === "locked",
    },
  })

  res.json({
    business_model: updated,
    finance: updatedFinance
      ? {
          business_model: updatedFinance.business_model,
          seller_type: updatedFinance.seller_type,
          settlement_responsibility: updatedFinance.settlement_responsibility,
          grand_total: numVal(updatedFinance.grand_total),
        }
      : null,
    merchant_finance: merchantFinance,
  })
}
