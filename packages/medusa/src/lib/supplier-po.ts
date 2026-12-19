// Shared Phase 5 supplier purchase-order helpers used by admin and supplier apps.
import { syncSupplierCostExpense, writeModelAudit, writeOrderStatus } from "./business-models"

const QUALITY = ["pending", "passed", "partial", "failed"]

export async function recordGoodsReceipt(
  scope: any,
  input: {
    orderId: string
    poId: string
    quality_status?: string
    notes?: string | null
    received_at?: Date | null
    received_by?: string | null
    items?: { item_id?: string; id?: string; received_qty: number }[] | null
  }
): Promise<{ ok: true; receipt: any; purchase_order: any; items: any[] } | { ok: false; status: number; error: string }> {
  const supplierService = scope.resolve("supplier") as any
  const po = await supplierService.retrieveSupplierPurchaseOrder(input.poId).catch(() => null)
  if (!po || po.order_id !== input.orderId) {
    return { ok: false, status: 404, error: "Purchase order not found for this order." }
  }
  if (["draft", "cancelled", "rejected"].includes(po.status)) {
    return { ok: false, status: 409, error: "This purchase order is not open for goods receipt." }
  }
  const quality = String(input.quality_status ?? "passed")
  if (!QUALITY.includes(quality)) {
    return { ok: false, status: 400, error: "quality_status must be pending, passed, partial or failed." }
  }

  const poItems = (await supplierService.listSupplierPurchaseItems({ purchase_order_id: po.id })) as any[]
  const updates = new Map<string, number>()
  if (Array.isArray(input.items) && input.items.length) {
    for (const row of input.items) {
      const itemId = String(row.item_id ?? row.id ?? "")
      const item = poItems.find((i) => i.id === itemId)
      if (!item) return { ok: false, status: 400, error: "Unknown purchase order item." }
      const received = Number(row.received_qty)
      if (!Number.isFinite(received) || received < 0 || received > Number(item.quantity)) {
        return { ok: false, status: 400, error: "received_qty must be between 0 and ordered quantity." }
      }
      updates.set(item.id, received)
    }
  } else if (quality === "passed") {
    for (const item of poItems) updates.set(item.id, Number(item.quantity))
  }

  for (const [id, received] of updates) {
    await supplierService.updateSupplierPurchaseItems({ id, received_qty: received })
  }
  const updatedItems = (await supplierService.listSupplierPurchaseItems({ purchase_order_id: po.id })) as any[]
  const receipt = await supplierService.createGoodsReceipts({
    purchase_order_id: po.id,
    received_at: input.received_at ?? new Date(),
    received_by: input.received_by ?? null,
    quality_status: quality,
    notes: input.notes ?? null,
  })

  const allReceived =
    updatedItems.length > 0 &&
    updatedItems.every((item) => Number(item.received_qty ?? 0) >= Number(item.quantity ?? 0))
  let updatedPo = po
  if (allReceived && po.status !== "received") {
    updatedPo = await supplierService.updateSupplierPurchaseOrders({
      id: po.id,
      status: "received",
      metadata: {
        ...(po.metadata ?? {}),
        receipt_quality_status: quality,
        received_at: (input.received_at ?? new Date()).toISOString(),
      },
    })
  }
  await syncSupplierCostExpense(scope, updatedPo)
  await writeOrderStatus(scope, {
    order_id: input.orderId,
    scope: "order",
    status: "goods_receipt",
    note: `Goods receipt for ${po.number}: ${quality}`,
    changed_by: input.received_by ?? "system",
  })
  return { ok: true, receipt, purchase_order: updatedPo, items: updatedItems }
}

export async function writeSupplierPoAudit(
  scope: any,
  actor: { id: string; email?: string | null; role?: string | null; type?: string },
  orderId: string,
  action: string,
  details?: Record<string, unknown>
) {
  const type = actor.type ?? "user"
  if (type === "user" && actor.role) {
    await writeModelAudit(scope, { id: actor.id, email: actor.email ?? "", role: actor.role }, {
      action,
      order_id: orderId,
      details: details ?? {},
    })
    return
  }
  const audit = scope.resolve("admin_audit") as any
  await audit.createAdminAuditLogs({
    actor_type: type,
    actor_id: actor.id,
    actor_email: actor.email ?? type,
    role: actor.role ?? type,
    action,
    entity: "order",
    entity_id: orderId,
    details: details ?? {},
  })
}
