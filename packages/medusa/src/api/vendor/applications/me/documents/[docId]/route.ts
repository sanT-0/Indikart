import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../../../auth-helper"
import { verifyPrivateDocToken } from "../../../../../../lib/private-docs"

// Private KYC document download for the owning vendor (bearer token or signed link).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const docId = req.params.docId
  const signed = verifyPrivateDocToken("kyc-document", docId, req.query as any)

  const vendorService = req.scope.resolve("vendor") as any
  let doc: any
  try {
    doc = await vendorService.retrieveVendorKYCDocument(docId)
  } catch {
    doc = null
  }
  if (!doc || !doc.content_base64) {
    res.status(404).json({ message: "Document not found." })
    return
  }

  if (!signed) {
    const authIdentityId = await getVendorAuthIdentityId(req)
    if (!authIdentityId) {
      res.status(401).json({ message: "Not authenticated." })
      return
    }
    const application = await getApplicationForAuthIdentity(req, authIdentityId)
    if (!application || doc.application_id !== application.id) {
      res.status(404).json({ message: "Document not found." })
      return
    }
  }

  res.setHeader("content-type", doc.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${String(doc.file_name).replace(/["\\\r\n]/g, "_")}"`)
  res.setHeader("cache-control", "private, no-store")
  res.setHeader("x-content-type-options", "nosniff")
  res.send(Buffer.from(doc.content_base64, "base64"))
}
