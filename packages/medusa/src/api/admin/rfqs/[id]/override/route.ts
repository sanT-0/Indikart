import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { cleanText, overrideRfqStatus, writeActorAudit } from "../../../../../lib/rfq-service"

// Admin status override with reason; logged in RFQ events and admin audit.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const body = (req.body ?? {}) as Record<string, any>
  const status = cleanText(body.status, 30)
  const note = cleanText(body.note, 1000)
  if (!status) {
    res.status(400).json({ message: "status is required." })
    return
  }
  const rfqActor = { type: "admin" as const, id: actor.id, email: actor.email, role: actor.role }
  const result = await overrideRfqStatus(req.scope, {
    rfqId: req.params.id,
    status,
    note,
    actor: rfqActor,
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  await writeAudit(req, actor, {
    action: "rfq.override",
    entity: "rfq",
    entity_id: req.params.id,
    details: { status, note },
  })
  await writeActorAudit(req.scope, rfqActor, {
    action: "rfq.override",
    entity: "rfq",
    entity_id: req.params.id,
    details: { status, note },
  })
  res.json({ rfq: result.rfq })
}
