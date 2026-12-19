import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../auth-helper"
import { createPrivateDocToken } from "../../../../lib/private-docs"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const authIdentityId = await getVendorAuthIdentityId(req)
  if (!authIdentityId) {
    res.status(401).json({ message: "Not authenticated." })
    return
  }

  const application = await getApplicationForAuthIdentity(req, authIdentityId)
  if (!application) {
    res.status(404).json({ message: "No onboarding application found." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any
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
      download_url: d.content_base64 ? createPrivateDocToken("kyc-document", d.id).url : null,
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