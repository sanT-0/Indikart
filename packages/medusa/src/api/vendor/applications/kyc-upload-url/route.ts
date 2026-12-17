import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../auth-helper"
import { COMPLIANCE_DOC_MIME, PRIVATE_DOC_MAX_BYTES } from "../../../../lib/private-docs"

const ALLOWED_TYPES = [
  "gst_certificate",
  "pan_card",
  "cancelled_cheque",
  "signatory_id",
] as const

// Upload contract for KYC documents. There is no public upload URL: clients post
// the base64 document directly to /vendor/applications/kyc with their bearer token.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const authIdentityId = await getVendorAuthIdentityId(req)
  if (!authIdentityId) {
    res.status(401).json({ message: "Not authenticated." })
    return
  }

  const application = await getApplicationForAuthIdentity(req, authIdentityId)
  if (!application) {
    res.status(404).json({ message: "Application not found." })
    return
  }
  if (application.status !== "kyc_upload") {
    res.status(400).json({ message: `Application is in ${application.status} state.` })
    return
  }

  const { document_type, file_size } = (req.body ?? {}) as {
    document_type?: string
    file_size?: number
  }
  if (!ALLOWED_TYPES.includes(document_type as (typeof ALLOWED_TYPES)[number])) {
    res.status(400).json({ message: "Invalid document type." })
    return
  }
  if (Number(file_size ?? 0) > PRIVATE_DOC_MAX_BYTES) {
    res.status(400).json({ message: "File size must be under 5 MB." })
    return
  }

  res.json({
    upload_url: "/vendor/applications/kyc",
    method: "POST",
    content_type: "application/json",
    max_bytes: PRIVATE_DOC_MAX_BYTES,
    allowed_mime: COMPLIANCE_DOC_MIME,
  })
}
