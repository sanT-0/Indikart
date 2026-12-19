import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import {
  addEvent,
  cleanText,
  queueNotification,
  writeActorAudit,
} from "../../../../../lib/rfq-service"

// Admin assigns an RFQ to a vendor and/or an internal operator.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const rfqService = req.scope.resolve("rfq") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const body = (req.body ?? {}) as Record<string, any>

  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(req.params.id)
  } catch {
    rfq = null
  }
  if (!rfq) {
    res.status(404).json({ message: "RFQ not found." })
    return
  }
  if (["converted", "cancelled"].includes(rfq.status)) {
    res.status(409).json({ message: `RFQ is ${rfq.status} and cannot be reassigned.` })
    return
  }

  const update: Record<string, any> = {}
  if ("vendor_id" in body) {
    const vendorId = cleanText(body.vendor_id, 100) || null
    if (vendorId) {
      const { data: vendors } = await query.graph({
        entity: "vendor",
        fields: ["id", "company_name", "metadata"],
        filters: { id: vendorId },
      })
      const vendor = (vendors as any[])[0]
      if (!vendor) {
        res.status(400).json({ message: "Vendor not found." })
        return
      }
      update.assigned_vendor_id = vendorId
      if (vendor.metadata?.login_email) {
        await queueNotification(req.scope, {
          template: "rfq.assigned_vendor",
          recipient_type: "vendor",
          recipient_id: vendorId,
          recipient_email: vendor.metadata.login_email,
          subject: `RFQ ${rfq.number} assigned to you`,
          payload: { rfq_id: rfq.id, rfq_number: rfq.number },
          entity_id: rfq.id,
        })
      }
    } else {
      update.assigned_vendor_id = null
    }
  }
  if ("user_id" in body) {
    const userId = cleanText(body.user_id, 100) || null
    if (userId) {
      try {
        const users = req.scope.resolve(Modules.USER) as any
        await users.retrieveUser(userId)
      } catch {
        res.status(400).json({ message: "Operator user not found." })
        return
      }
    }
    update.assigned_user_id = userId
  }
  if (!Object.keys(update).length) {
    res.status(400).json({ message: "Provide vendor_id and/or user_id." })
    return
  }
  if (rfq.status === "submitted") update.status = "in_review"
  const updated = await rfqService.updateRfqs({ id: rfq.id, ...update })
  const rfqActor = {
    type: "admin" as const,
    id: actor.id,
    email: actor.email,
    role: actor.role,
  }
  await addEvent(req.scope, {
    rfq_id: rfq.id,
    event: "rfq_assigned",
    actor: rfqActor,
    note: cleanText(body.note, 500) || null,
    data: update,
  })
  await writeAudit(req, actor, {
    action: "rfq.assign",
    entity: "rfq",
    entity_id: rfq.id,
    details: update,
  })
  await writeActorAudit(req.scope, rfqActor, {
    action: "rfq.assign",
    entity: "rfq",
    entity_id: rfq.id,
    details: update,
  })
  res.json({ rfq: updated })
}
