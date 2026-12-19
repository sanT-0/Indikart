import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"
import { numVal, writeModelAudit, writeOrderStatus } from "../../../../../lib/business-models"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const id = req.params.id
  const body = (req.body ?? {}) as Record<string, any>
  const decision = String(body.decision ?? body.action ?? "approve").trim()
  if (!["approve", "reject"].includes(decision)) {
    res.status(400).json({ message: "decision must be approve or reject." })
    return
  }
  const ext = req.scope.resolve("order_extension") as any
  const refund = await ext.retrieveOrderRefund(id).catch(() => null)
  if (!refund) {
    res.status(404).json({ message: "Refund not found." })
    return
  }
  if (refund.status !== "requested") {
    res.status(409).json({ message: `Refund is already ${refund.status}.` })
    return
  }
  const status = decision === "approve" ? "approved" : "rejected"
  const note = cleanText(body.notes, 1000)
  const updated = await ext.updateOrderRefunds({
    id,
    status,
    approved_by: actor.id,
    approved_at: new Date(),
    notes: note ? [refund.notes, note].filter(Boolean).join("\n") : refund.notes,
  })
  await writeOrderStatus(req.scope, {
    order_id: refund.order_id,
    scope: "payment",
    status: `refund_${status}`,
    note: note || `Refund ${status}`,
    changed_by: actor.email,
  })
  await writeModelAudit(req.scope, actor, {
    action: `refund.${decision}`,
    order_id: refund.order_id,
    details: { refund_id: id, amount: numVal(refund.amount), status },
  })
  res.json({ refund: { ...updated, amount: numVal(updated.amount) } })
}
