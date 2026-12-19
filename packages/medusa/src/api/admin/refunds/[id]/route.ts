import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"
import { cleanText } from "../../../../lib/account-rules"
import { applyProcessedRefund, writeOrderStatus } from "../../../../lib/business-models"

// Approve, reject or process a refund. Processing updates marketplace ledger
// rows (or records clawbacks) / recomputes merchant-exporter margin.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const ext = req.scope.resolve("order_extension") as any
  let refund: any
  try {
    refund = await ext.retrieveOrderRefund(req.params.id)
  } catch {
    res.status(404).json({ message: "Refund not found." })
    return
  }

  const status = String((req.body as any)?.status ?? "").trim()
  const now = new Date()

  if (status === "approved") {
    if (refund.status !== "requested") {
      res.status(409).json({ message: `Cannot approve a ${refund.status} refund.` })
      return
    }
    refund = await ext.updateOrderRefunds({
      id: refund.id,
      status: "approved",
      approved_by: actor.email,
      approved_at: now,
      notes: cleanText((req.body as any)?.notes, 1000) ?? refund.notes,
    })
  } else if (status === "rejected") {
    if (!["requested", "approved"].includes(refund.status)) {
      res.status(409).json({ message: `Cannot reject a ${refund.status} refund.` })
      return
    }
    refund = await ext.updateOrderRefunds({
      id: refund.id,
      status: "rejected",
      notes: cleanText((req.body as any)?.notes, 1000) ?? refund.notes,
    })
  } else if (status === "processed") {
    if (refund.status !== "approved") {
      res.status(409).json({ message: "Approve the refund before processing it." })
      return
    }
    refund = await ext.updateOrderRefunds({
      id: refund.id,
      status: "processed",
      processed_at: now,
      provider: "manual",
      provider_refund_ref: cleanText((req.body as any)?.provider_refund_ref, 120),
      notes: cleanText((req.body as any)?.notes, 1000) ?? refund.notes,
    })
    const applied = await applyProcessedRefund(req.scope, refund, actor.id)
    await writeOrderStatus(req.scope, {
      order_id: refund.order_id,
      scope: "order",
      status: "refund_processed",
      note: `Refund ${refund.id} processed${applied.adjustments ? ` (${applied.adjustments} clawback adjustment(s))` : ""}`,
      changed_by: actor.email,
    })
  } else {
    res.status(400).json({ message: "status must be approved, rejected or processed." })
    return
  }

  await writeAudit(req, actor, {
    action: `order.refund_${status}`,
    entity: "order_refund",
    entity_id: refund.id,
    details: { order_id: refund.order_id, amount: refund.amount },
  })
  res.json({ refund })
}
