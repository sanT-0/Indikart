import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any

  // Find application by user_id (which is the auth identity id)
  const [application] = await vendorService.listVendorApplications({ user_id: vendorId })

  if (!application) {
    res.status(404).json({ message: "No onboarding application found." })
    return
  }

  // Also get KYC documents
  const documents = await vendorService.listVendorKYCDocuments({ application_id: application.id })

  res.json({
    application: sanitizeApplication(application),
    documents: documents.map((d: any) => ({
      id: d.id,
      document_type: d.document_type,
      file_name: d.file_name,
      file_size: d.file_size,
      mime_type: d.mime_type,
      ocr_data: d.ocr_data,
      status: d.status,
      created_at: d.created_at,
    })),
  })
}

function sanitizeApplication(app: Record<string, any>) {
  return {
    id: app.id,
    email: app.email,
    phone: app.phone,
    email_verified: app.email_verified,
    phone_verified: app.phone_verified,
    entity_type: app.entity_type,
    legal_name: app.legal_name,
    trade_name: app.trade_name,
    pan: app.pan,
    gstin: app.gstin,
    iec: app.iec,
    address: app.address,
    business_category: app.business_category,
    status: app.status,
    rejection_reason: app.rejection_reason,
    gsp_response: app.gsp_response,
    created_at: app.created_at,
  }
}