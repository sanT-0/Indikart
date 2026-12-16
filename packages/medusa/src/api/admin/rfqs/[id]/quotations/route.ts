import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { cleanText, createQuotationVersion } from "../../../../../lib/rfq-service"

// Admin creates/revises a quotation on behalf of a vendor.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const body = (req.body ?? {}) as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  let vendorId: string | null = cleanText(body.vendor_id, 100) || null
  if (vendorId) {
    const { data: vendors } = await query.graph({
      entity: "vendor",
      fields: ["id"],
      filters: { id: vendorId },
    })
    if (!(vendors as any[]).length) {
      res.status(400).json({ message: "Vendor not found." })
      return
    }
  } else {
    const rfqService = req.scope.resolve("rfq") as any
    const items = await rfqService.listRfqItems({ rfq_id: req.params.id })
    const vendorIds = Array.from(new Set((items as any[]).map((i) => i.vendor_id).filter(Boolean)))
    vendorId = vendorIds.length === 1 ? String(vendorIds[0]) : null
  }
  const result = await createQuotationVersion(req.scope, {
    rfqId: req.params.id,
    body,
    actor: { type: "admin", id: actor.id, email: actor.email, role: actor.role },
    vendorId,
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  await writeAudit(req, actor, {
    action: "quotation.submitted_on_behalf",
    entity: "rfq",
    entity_id: req.params.id,
    details: {
      quotation_id: result.quotation.id,
      version: result.quotation.version,
      vendor_id: vendorId,
    },
  })
  res.status(201).json({ quotation: result.quotation })
}
