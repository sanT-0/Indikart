import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import { recomputeMerchantFinance, syncSupplierCostExpense, writeOrderStatus } from "../../../../../lib/business-models"

const QUALITY = ["pending", "passed", "partial", "failed"]

// Records received quantities + QC notes against a supplier purchase order.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const supplierService = req.scope.resolve("supplier") as any
  let po: any
  try {
    po = await supplierService.retrieveSupplierPurchaseOrder(req.params.id)
  } catch {
    res.status(404).json({ message: "Purchase order not found." })
    return
  }
  if (["cancelled", "rejected", "draft", "sent"].includes(po.status)) {
    res.status(409).json({ message: `Cannot receive goods against a ${po.status} purchase order.` })
    return
  }

  const body = (req.body ?? {}) as Record<string, any>
  const quality = String(body.quality_status ?? "passed").trim()
  if (!QUALITY.includes(quality)) {
    res.status(400).json({ message: "quality_status must be pending, passed, partial or failed." })
    return
  }

  const items = (await supplierService.listSupplierPurchaseItems({ purchase_order_id: po.id })) as any[]
  const updates = Array.isArray(body.items) ? (body.items as any[]) : []
  const receivedByItem = new Map<string, number>()
  for (const update of updates) {
    const itemId = String(update?.item_id ?? "")
    const qty = Number(update?.received_qty ?? 0)
    if (!itemId || !Number.isFinite(qty) || qty < 0) {
      res.status(400).json({ message: "Each receipt line needs item_id and a non-negative received_qty." })
      return
    }
    if (!items.some((item) => item.id === itemId)) {
      res.status(400).json({ message: "Receipt line does not belong to this purchase order." })
      return
    }
    receivedByItem.set(itemId, qty)
  }

  const now = new Date()
  let allReceived = items.length > 0
  for (const item of items) {
    const added = receivedByItem.get(item.id)
    if (added === undefined) {
      if (Number(item.received_qty ?? 0) < Number(item.quantity ?? 0)) allReceived = false
      continue
    }
    const nextQty = Math.max(0, Number(item.received_qty ?? 0) + added)
    await supplierService.updateSupplierPurchaseItems({ id: item.id, received_qty: nextQty })
    if (nextQty < Number(item.quantity ?? 0)) allReceived = false
  }

  const receipt = await supplierService.createGoodsReceipts({
    purchase_order_id: po.id,
    received_at: now,
    received_by: actor.email,
    quality_status: quality,
    notes: cleanText(body.notes, 1000),
  })

  const updated = await supplierService.updateSupplierPurchaseOrders({
    id: po.id,
    ...(allReceived ? { status: "received" } : {}),
  })
  await syncSupplierCostExpense(req.scope, updated)
  await recomputeMerchantFinance(req.scope, po.order_id)
  await writeOrderStatus(req.scope, {
    order_id: po.order_id,
    scope: "order",
    status: `goods_receipt:${po.number}`,
    note: quality === "passed" ? "Goods received" : `Goods receipt (${quality})`,
    changed_by: actor.email,
  })
  await writeAudit(req, actor, {
    action: "supplier_po.receive",
    entity: "supplier_purchase_order",
    entity_id: po.id,
    details: { goods_receipt_id: receipt.id, quality_status: quality, all_received: allReceived },
  })
  res.status(201).json({ purchase_order: updated, goods_receipt: receipt })
}
