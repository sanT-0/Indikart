import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../lib/admin"
import { createPrivateDocToken } from "../../../lib/private-docs"

// Vendor onboarding applications with private KYC document metadata.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support", "finance"]))) return

  const vendorService = req.scope.resolve("vendor") as any
  const applications = (await vendorService.listVendorApplications(
    {},
    { take: 100, order: { created_at: "DESC" } }
  )) as any[]
  const appIds = applications.map((a) => a.id)
  const documents = appIds.length
    ? ((await vendorService.listVendorKYCDocuments({ application_id: { $in: appIds } })) as any[])
    : []

  res.json({
    applications: applications.map((app) => ({
      id: app.id,
      email: app.email,
      phone: app.phone,
      legal_name: app.legal_name,
      trade_name: app.trade_name,
      pan: app.pan,
      gstin: app.gstin,
      iec: app.iec,
      status: app.status,
      rejection_reason: app.rejection_reason,
      bank_ready: Boolean(app.bank_account),
      created_at: app.created_at,
      documents: documents
        .filter((d) => d.application_id === app.id)
        .map((d) => ({
          id: d.id,
          document_type: d.document_type,
          file_name: d.file_name,
          file_size: d.file_size,
          mime_type: d.mime_type,
          status: d.status,
          created_at: d.created_at,
          has_content: Boolean(d.content_base64),
          signed_download_url: d.content_base64
            ? createPrivateDocToken("kyc-document", d.id).url
            : null,
        })),
    })),
  })
}
