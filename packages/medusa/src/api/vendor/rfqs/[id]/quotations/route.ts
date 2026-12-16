import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createQuotationVersion, writeActorAudit } from "../../../../../lib/rfq-service"

// Vendor creates or revises a quotation for an RFQ containing their products.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const vendorService = req.scope.resolve("vendor") as any
  let vendor: any
  try {
    vendor = await vendorService.retrieveVendor(vendorId)
  } catch {
    vendor = null
  }
  if (!vendor) {
    res.status(401).json({ message: "Vendor account not found." })
    return
  }
  const email = vendor.metadata?.login_email ?? null
  const actor = { type: "vendor" as const, id: vendorId, email, role: "vendor" }
  const body = (req.body ?? {}) as any
  const result = await createQuotationVersion(req.scope, {
    rfqId: req.params.id,
    body,
    actor,
    vendorId,
  })
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  await writeActorAudit(req.scope, actor, {
    action: "quotation.submitted",
    entity: "rfq",
    entity_id: req.params.id,
    details: { quotation_id: result.quotation.id, version: result.quotation.version },
  })
  res.status(201).json({ quotation: result.quotation })
}
