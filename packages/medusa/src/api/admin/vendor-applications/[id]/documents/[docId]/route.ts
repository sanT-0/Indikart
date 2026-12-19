import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../../lib/admin"

const REVIEW_STATUSES = ["verified", "rejected"] as const

// Record the operator's review decision for one KYC document.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const vendorService = req.scope.resolve("vendor") as any
  let doc: any
  try {
    doc = await vendorService.retrieveVendorKYCDocument(req.params.docId)
  } catch {
    doc = null
  }
  if (!doc || doc.application_id !== req.params.id) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  const status = String((req.body as any)?.status ?? "")
  if (!(REVIEW_STATUSES as readonly string[]).includes(status)) {
    res.status(400).json({ message: "Review status must be verified or rejected." })
    return
  }
  const saved = await vendorService.updateVendorKYCDocuments({ id: doc.id, status })
  await writeAudit(req, actor, {
    action: "vendor_kyc.document_review",
    entity: "vendor_kyc_document",
    entity_id: doc.id,
    details: { application_id: doc.application_id, before: doc.status, after: status },
  })
  res.json({ ok: true, document: { id: saved.id, status: saved.status } })
}

// Authenticated admin download of a private vendor KYC document.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support", "finance"]))) return

  const vendorService = req.scope.resolve("vendor") as any
  let doc: any
  try {
    doc = await vendorService.retrieveVendorKYCDocument(req.params.docId)
  } catch {
    doc = null
  }
  if (!doc || doc.application_id !== req.params.id || !doc.content_base64) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  res.setHeader("content-type", doc.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${String(doc.file_name).replace(/["\\\r\n]/g, "_")}"`)
  res.setHeader("cache-control", "private, no-store")
  res.setHeader("x-content-type-options", "nosniff")
  res.send(Buffer.from(doc.content_base64, "base64"))
}
