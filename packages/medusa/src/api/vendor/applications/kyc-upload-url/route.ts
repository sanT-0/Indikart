import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const ALLOWED_TYPES = [
  "gst_certificate",
  "pan_card",
  "cancelled_cheque",
  "signatory_id",
] as const

type DocumentType = (typeof ALLOWED_TYPES)[number]

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated." })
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

  const vendorService = req.scope.resolve("vendor") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const { data: applications } = await query.graph({
    entity: "vendor_application",
    fields: ["id", "status"],
    filters: { user_id: vendorId },
  })
  const application = applications[0]
  if (!application) {
    res.status(404).json({ message: "Application not found." })
    return
  }
  if (application.status !== "kyc_upload") {
    res.status(400).json({ message: `Application is in ${application.status} state.` })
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