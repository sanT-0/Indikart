import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import { recordGoodsReceipt, writeSupplierPoAudit } from "../../../../../lib/supplier-po"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.id
  const body = (req.body ?? {}) as Record<string, any>
  const poId = cleanText(body.purchase_order_id, 80)
  if (!poId) {
    res.status(400).json({ message: "purchase_order_id is required." })
    return
  }
  const receivedAt = body.received_at ? new Date(String(body.received_at)) : null
  const result = await recordGoodsReceipt(req.scope, {
    orderId,
    poId,
    quality_status: body.quality_status,
    notes: cleanText(body.notes, 1000),
    received_at: receivedAt && !Number.isNaN(receivedAt.getTime()) ? receivedAt : null,
    received_by: actor.email,
    items: Array.isArray(body.items) ? body.items : null,
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  await writeSupplierPoAudit(req.scope, actor, orderId, "goods_receipt.create", {
    purchase_order_id: poId,
    receipt_id: result.receipt.id,
    quality_status: result.receipt.quality_status,
  })
  res.status(201).json({ receipt: result.receipt, purchase_order: result.purchase_order, items: result.items })
}
