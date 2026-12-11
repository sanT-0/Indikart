import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Step 3: Submit business details
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  // Find application by user_id
  const { data: applications } = await query.graph({
    entity: "vendor_application",
    fields: ["id", "status", "email_verified", "phone_verified"],
    filters: { user_id: vendorId },
  })
  const application = applications[0]
  if (!application) {
    res.status(404).json({ message: "Application not found." })
    return
  }
  if (application.status !== "started") {
    res.status(400).json({ message: `Application is in ${application.status} state.` })
    return
  }

  const {
    entity_type,
    legal_name,
    trade_name,
    pan,
    gstin,
    iec,
    address,
    business_category,
  } = req.body as {
    entity_type: string
    legal_name: string
    trade_name: string
    pan: string
    gstin: string
    iec?: string
    address: Record<string, any>
    business_category: string[]
  }

  // Basic validation
  if (!entity_type || !legal_name || !trade_name || !pan || !gstin || !address) {
    res.status(400).json({ message: "All business detail fields are required." })
    return
  }

  // Validate PAN format
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    res.status(400).json({ message: "Invalid PAN format." })
    return
  }

  // Validate GSTIN format
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin)) {
    res.status(400).json({ message: "Invalid GSTIN format." })
    return
  }

  // Check GSTIN uniqueness
  const [existingGstin] = await vendorService.listVendorApplications({ gstin })
  if (existingGstin && existingGstin.id !== application.id) {
    res.status(409).json({ message: "This GSTIN is already registered." })
    return
  }

  // Check PAN uniqueness
  const [existingPan] = await vendorService.listVendorApplications({ pan })
  if (existingPan && existingPan.id !== application.id) {
    res.status(409).json({ message: "This PAN is already registered." })
    return
  }

  // Simulate GSP API call for GSTIN verification
  // In production, call real GSP API here
  const gspResponse = await mockGspVerification(gstin, legal_name, trade_name)

  const updated = await vendorService.updateVendorApplications(application.id, {
    entity_type,
    legal_name,
    trade_name,
    pan,
    gstin,
    iec: iec ?? null,
    address,
    business_category,
    status: "kyc_upload",
    gsp_response: gspResponse,
  })

  res.json({ application: sanitizeApplication(updated) })
}

async function mockGspVerification(
  gstin: string,
  legalName: string,
  tradeName: string
): Promise<Record<string, any>> {
  // Simulated response - in production call real GSP API
  return {
    gstin,
    legal_name: legalName.toUpperCase(),
    trade_name: tradeName,
    status: "ACTIVE",
    taxpayer_type: "Regular",
    constitution: "Proprietorship",
    composition_scheme: false,
    address: { state: "Rajasthan", city: "Jaipur" },
    verified_at: new Date().toISOString(),
  }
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