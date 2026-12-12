import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../auth-helper"

const ALLOWED_TYPES = [
  "gst_certificate",
  "pan_card",
  "cancelled_cheque",
  "signatory_id",
] as const

type DocumentType = (typeof ALLOWED_TYPES)[number]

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

  const { document_type, file_name, file_size, mime_type } = req.body as {
    document_type: string
    file_name: string
    file_size: number
    mime_type: string
  }

  if (!ALLOWED_TYPES.includes(document_type as DocumentType)) {
    res.status(400).json({ message: "Invalid document type." })
    return
  }

  if (file_size > 5 * 1024 * 1024) {
    res.status(400).json({ message: "File size must be under 5MB." })
    return
  }

  // In production, generate a presigned URL for R2/S3 upload
  // For now, return a mock upload URL
  const uploadUrl = `/api/vendor/applications/${application.id}/kyc-upload`
  const uploadId = `vkycd_${Date.now()}`

  res.json({
    upload_id: uploadId,
    upload_url: uploadUrl,
    method: "POST",
    headers: { "content-type": mime_type },
    expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  })
}