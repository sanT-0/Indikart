import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../auth-helper"
import { createPrivateDocToken, parsePrivateDocument } from "../../../../lib/private-docs"

const ALLOWED_TYPES = [
  "gst_certificate",
  "pan_card",
  "cancelled_cheque",
  "signatory_id",
] as const

// Upload a KYC document as private inline storage (base64, <= 5 MB). External
// URLs are no longer accepted; downloads go through authenticated/signed routes.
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

  const body = (req.body ?? {}) as Record<string, unknown>
  const documentType = String(body.document_type ?? "")
  if (!ALLOWED_TYPES.includes(documentType as any)) {
    res.status(400).json({ message: "Invalid document type." })
    return
  }

  const parsed = parsePrivateDocument(body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any
  const [existing] = await vendorService.listVendorKYCDocuments({
    application_id: application.id,
    document_type: documentType,
  })
  if (existing?.content_base64) {
    res.status(409).json({ message: "This document type was already uploaded." })
    return
  }

  const data = {
    file_url: "private://vendor-kyc-document",
    file_name: parsed.row.file_name,
    file_size: parsed.row.size_bytes,
    mime_type: parsed.row.mime_type,
    ocr_data: body.ocr_data ?? null,
    status: "uploaded",
    content_base64: parsed.row.content_base64,
  }
  // Legacy metadata-only rows can be replaced with the private upload.
  const document = existing
    ? await vendorService.updateVendorKYCDocuments({ id: existing.id, ...data })
    : await vendorService.createVendorKYCDocuments({
        application_id: application.id,
        document_type: documentType,
        ...data,
      })

  const allDocs = await vendorService.listVendorKYCDocuments({
    application_id: application.id,
  })
  if (allDocs.filter((d: any) => d.content_base64).length >= 4) {
    await vendorService.updateVendorApplications({
      id: application.id,
      status: "compliance_check",
    })
  }

  res.status(201).json({
    document: {
      id: document.id,
      document_type: document.document_type,
      file_name: document.file_name,
      file_size: document.file_size,
      mime_type: document.mime_type,
      status: document.status,
      created_at: document.created_at,
      download_url: createPrivateDocToken("kyc-document", document.id).url,
    },
    all_uploaded: allDocs.length >= 4,
  })
}
