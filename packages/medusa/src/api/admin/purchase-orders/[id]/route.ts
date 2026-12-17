import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"
import { updateSupplierPoStatus } from "../../../../lib/purchase-orders"
import { cleanText } from "../../../../lib/account-rules"
import { queueOrderNotification } from "../../../../lib/business-models"

// Admin moves a supplier PO through send/confirm/reject/ready/dispatch/cancel.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const status = String((req.body as any)?.status ?? "").trim()
  const result = await updateSupplierPoStatus(req.scope, {
    po_id: req.params.id,
    status,
    actor: "admin",
    actorId: actor.id,
    note: cleanText((req.body as any)?.note, 1000),
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  const po = result.po

  if (status === "sent") {
    const supplierService = req.scope.resolve("supplier") as any
    try {
      const supplier = await supplierService.retrieveSupplier(po.supplier_id)
      await queueOrderNotification(req.scope, {
        template: "supplier.po_sent",
        recipient_type: "supplier",
        recipient_id: supplier.id,
        recipient_email: supplier.email,
        subject: `Purchase order ${po.number} from Indikartz`,
        payload: { purchase_order_id: po.id, number: po.number, order_id: po.order_id },
        entity_type: "supplier_purchase_order",
        entity_id: po.id,
      })
    } catch {
      // supplier lookup is best-effort for the outbox row
    }
  }

  await writeAudit(req, actor, {
    action: `supplier_po.${status}`,
    entity: "supplier_purchase_order",
    entity_id: po.id,
    details: { order_id: po.order_id, supplier_id: po.supplier_id },
  })
  res.json({ purchase_order: po })
}
