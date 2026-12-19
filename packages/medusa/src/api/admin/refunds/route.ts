import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../lib/admin"
import { cleanText } from "../../../lib/account-rules"
import {
  ensureOrderBusinessModel,
  numVal,
  refundKindFor,
  writeOrderStatus,
} from "../../../lib/business-models"

// Records a refund request against an order (buyer request or operator-initiated).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "finance"])
  if (!actor) return

  const body = (req.body ?? {}) as Record<string, any>
  const orderId = cleanText(body.order_id, 100)
  const reason = cleanText(body.reason, 500)
  const amount = Number(body.amount)
  if (!orderId || !reason) {
    res.status(400).json({ message: "order_id and reason are required." })
    return
  }
  if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount) !== amount) {
    res.status(400).json({ message: "Refund amount must be a positive integer amount in paise." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = req.scope.resolve("order_extension") as any
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "total", "items.id", "items.quantity"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  if (!order) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const existing = (await ext.listOrderRefunds({ order_id: orderId })) as any[]
  const committed = existing
    .filter((r) => ["requested", "approved", "processing", "processed"].includes(r.status))
    .reduce((sum, r) => sum + numVal(r.amount), 0)
  const orderTotal = numVal(order.total)
  const kind = refundKindFor(amount, orderTotal, committed)
  if (committed + amount > orderTotal) {
    res.status(409).json({ message: "Refund total would exceed the order total." })
    return
  }

  const rawItems = Array.isArray(body.items) ? (body.items as any[]) : []
  const lines = new Map<string, number>((order.items ?? []).map((i: any) => [i.id, Number(i.quantity ?? 0)]))
  const items: { order_line_item_id: string; quantity: number; amount: number }[] = []
  for (const raw of rawItems) {
    const lineItemId = String(raw?.line_item_id ?? "")
    const quantity = Number(raw?.quantity ?? 0)
    if (!lines.has(lineItemId) || !Number.isFinite(quantity) || quantity <= 0) {
      res.status(400).json({ message: "Refund items must reference an order line and a positive quantity." })
      return
    }
    if (quantity > (lines.get(lineItemId) ?? 0)) {
      res.status(409).json({ message: "Refund quantity exceeds the ordered quantity." })
      return
    }
    items.push({
      order_line_item_id: lineItemId,
      quantity,
      amount: Math.round((amount * quantity) / Math.max(1, rawItems.reduce((s, r) => s + Number(r?.quantity ?? 0), 0))),
    })
  }

  const model = await ensureOrderBusinessModel(req.scope, orderId)
  const refund = await ext.createOrderRefunds({
    order_id: orderId,
    business_model: model?.model ?? "marketplace",
    ...{ amount, raw_amount: { value: String(amount), precision: 20 } },
    currency_code: "inr",
    reason,
    kind,
    status: "requested",
    requested_by_type: ["customer", "vendor", "user"].includes(body.requested_by_type)
      ? body.requested_by_type
      : "user",
    requested_by_id: actor.id,
    restock: Boolean(body.restock),
    notes: cleanText(body.notes, 1000),
  })
  const createdItems = items.length
    ? await ext.createOrderRefundItems(
        items.map((item) => ({
          refund_id: refund.id,
          order_line_item_id: item.order_line_item_id,
          quantity: item.quantity,
          ...{ amount: item.amount, raw_amount: { value: String(item.amount), precision: 20 } },
        }))
      )
    : []

  await writeOrderStatus(req.scope, {
    order_id: orderId,
    scope: "order",
    status: "refund_requested",
    note: `${kind} refund ${amount} requested: ${reason}`,
    changed_by: actor.email,
  })
  await writeAudit(req, actor, {
    action: "order.refund_request",
    entity: "order_refund",
    entity_id: refund.id,
    details: { order_id: orderId, amount, kind, reason },
  })
  res.status(201).json({ refund: { ...refund, items: createdItems } })
}
