import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { canPoTransition, queueOrderNotification } from "../../../../lib/business-models"
import { updateSupplierPoStatus } from "../../../../lib/purchase-orders"

// Supplier confirms, rejects, marks ready or dispatches their own PO.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const supplierId = (req as any).auth_context?.actor_id as string | undefined
  if (!supplierId) {
    res.status(401).json({ message: "Not authenticated as a supplier." })
    return
  }
  const supplierService = req.scope.resolve("supplier") as any
  let po: any
  try {
    po = await supplierService.retrieveSupplierPurchaseOrder(req.params.id)
  } catch {
    po = null
  }
  if (!po || po.supplier_id !== supplierId) {
    res.status(404).json({ message: "Purchase order not found." })
    return
  }

  const status = String((req.body as any)?.status ?? "").trim()
  if (!canPoTransition(po.status, status, "supplier")) {
    res.status(409).json({ message: `Cannot move a ${po.status} purchase order to ${status}.` })
    return
  }
  const result = await updateSupplierPoStatus(req.scope, {
    po_id: po.id,
    status,
    actor: "supplier",
    actorId: supplierId,
    note: String((req.body as any)?.note ?? ""),
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }

  await queueOrderNotification(req.scope, {
    template: `supplier.po_${status}`,
    recipient_type: "admin",
    recipient_email: process.env.RFQ_ADMIN_EMAIL || process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
    subject: `Supplier PO ${po.number} ${status}`,
    payload: { purchase_order_id: po.id, number: po.number, order_id: po.order_id, status },
    entity_type: "supplier_purchase_order",
    entity_id: po.id,
  })

  res.json({ purchase_order: result.po })
}
