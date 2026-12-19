import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../../lib/admin"
import { ensureOrderBusinessModel, writeModelAudit, writeOrderStatus } from "../../../../../../lib/business-models"

// Lock the business model at the order approval stage so later changes need a reason.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id"],
    filters: { id: orderId },
  })
  if (!orders.length) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const ext = req.scope.resolve("order_extension") as any
  const row = await ensureOrderBusinessModel(req.scope, orderId)
  if (!row) {
    res.status(409).json({ message: "Assign a business model before locking it." })
    return
  }
  if (row.status === "locked") {
    res.json({ business_model: row })
    return
  }

  const now = new Date()
  const updated = await ext.updateOrderBusinessModels({
    id: row.id,
    status: "locked",
    locked_by: actor.id,
    locked_at: now,
  })
  await writeOrderStatus(req.scope, {
    order_id: orderId,
    scope: "order",
    status: `model_locked:${row.model}`,
    note: "Business model locked",
    changed_by: actor.email,
  })
  await writeModelAudit(req.scope, actor, {
    action: "order.model.lock",
    order_id: orderId,
    details: { model: row.model },
  })
  res.json({ business_model: updated })
}
