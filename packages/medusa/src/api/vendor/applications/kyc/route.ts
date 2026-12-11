import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const ALLOWED_TYPES = [
  "gst_certificate",
  "pan_card",
  "cancelled_cheque",
  "signatory_id",
] as const

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated." })
    return
  }

  const {
    document_type,
    file_url,
    file_name,
    file_size,
    mime_type,
    ocr_data,
  } = req.body as {
    document_type: string
    file_url: string
    file_name: string
    file_size: number
    mime_type: string
    ocr_data?: Record<string, any>
  }

  if (!ALLOWED_TYPES.includes(document_type as any)) {
    res.status(400).json({ message: "Invalid document type." })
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

  // Check if this document type was already uploaded
  const existing = await vendorService.listVendorKYCDocuments({
    application_id: application.id,
    document_type,
  })
  if (existing.length) {
    res.status(409).json({ message: "This document type was already uploaded." })
    return
  }

  const document = await vendorService.createVendorKYCDocuments({
    application_id: application.id,
    document_type,
    file_url,
    file_name,
    file_size,
    mime_type,
    ocr_data: ocr_data ?? null,
    status: "uploaded",
  })

  // Check if all 4 required documents are uploaded
  const allDocs = await vendorService.listVendorKYCDocuments({
    application_id: application.id,
  })
  if (allDocs.length >= 4) {
    await vendorService.updateVendorApplications(application.id, {
      status: "compliance_check",
    })
  }

  res.status(201).json({
    document: {
      id: document.id,
      document_type: document.document_type,
      file_name: document.file_name,
      status: document.status,
      created_at: document.created_at,
    },
    all_uploaded: allDocs.length >= 4,
  })
}