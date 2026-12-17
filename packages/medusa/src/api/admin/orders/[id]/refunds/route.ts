import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import {
  bigFields,
  ensureOrderBusinessModel,
  numVal,
  refundKindFor,
  writeModelAudit,
  writeOrderStatus,
} from "../../../../../lib/business-models"
import { captureOrderSnapshots } from "../../../../../lib/order-snapshots"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "finance"])
  if (!actor) return

  const orderId = req.params.id
  const body = (req.body ?? {}) as Record<string, any>
  const ext = req.scope.resolve("order_extension") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const { data: orders } = await query.graph({ entity: "order", fields: ["id"], filters: { id: orderId } })
  if (!orders.length) {
    res.status(404).json({ message: "Order not found." })
    return
  }
  let [finance] = await ext.listOrderFinances({ order_id: orderId })
  if (!finance) {
    await captureOrderSnapshots(req.scope, orderId).catch(() => null)
    ;[finance] = await ext.listOrderFinances({ order_id: orderId })
  }
  if (!finance) {
    res.status(409).json({ message: "Order finance snapshot is not ready yet." })
    return
  }
  const modelRow = await ensureOrderBusinessModel(req.scope, orderId)
  if (!modelRow) {
    res.status(409).json({ message: "Could not resolve the order business model." })
    return
  }

  const grandTotal = numVal(finance.grand_total)
  const existingRefunds = (await ext.listOrderRefunds({ order_id: orderId })) as any[]
  const alreadyRefunded = existingRefunds
    .filter((r) => ["requested", "approved", "processing", "processed"].includes(r.status))
    .reduce((sum, r) => sum + numVal(r.amount), 0)
  const remaining = Math.max(0, grandTotal - alreadyRefunded)
  const full = body.kind === "full" || body.full === true
  const rawAmount = body.amount != null ? Number(body.amount) : full ? remaining : NaN
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    res.status(400).json({ message: "Refund amount must be a positive integer in minor units." })
    return
  }
  const amount = Math.round(rawAmount)
  if (amount > remaining) {
    res.status(400).json({ message: `Refund exceeds refundable balance (${remaining}).` })
    return
  }
  const reason = cleanText(body.reason, 500)
  if (!reason) {
    res.status(400).json({ message: "Refund reason is required." })
    return
  }
  const kind = body.kind === "full" || body.kind === "partial" ? body.kind : refundKindFor(amount, grandTotal, alreadyRefunded)
  const currency = String(finance.currency_code ?? "inr").toLowerCase()

  const refund = await ext.createOrderRefunds({
    order_id: orderId,
    business_model: modelRow.model,
    ...bigFields("amount", amount),
    currency_code: currency,
    reason,
    kind,
    status: "requested",
    requested_by_type: "user",
    requested_by_id: actor.id,
    restock: Boolean(body.restock),
    notes: cleanText(body.notes, 1000),
  })

  const rawItems = Array.isArray(body.items) ? body.items : []
  const items: any[] = []
  for (const item of rawItems) {
    const lineId = cleanText(item.order_line_item_id, 100)
    const qty = Number(item.quantity)
    const lineAmount = Math.round(Number(item.amount ?? 0))
    if (!lineId || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(lineAmount) || lineAmount < 0) {
      res.status(400).json({ message: "Refund items need order_line_item_id, positive quantity and non-negative amount." })
      return
    }
    items.push({
      refund_id: refund.id,
      order_line_item_id: lineId,
      quantity: qty,
      ...bigFields("amount", lineAmount),
    })
  }
  const createdItems = items.length ? await ext.createOrderRefundItems(items) : []

  await writeOrderStatus(req.scope, {
    order_id: orderId,
    scope: "payment",
    status: "refund_requested",
    note: `${kind} refund ${amount} requested: ${reason}`,
    changed_by: actor.email,
  })
  await writeModelAudit(req.scope, actor, {
    action: "refund.request",
    order_id: orderId,
    details: { refund_id: refund.id, amount, kind, business_model: modelRow.model },
  })

  res.status(201).json({
    refund: { ...refund, amount: numVal(refund.amount), items: createdItems },
  })
}
