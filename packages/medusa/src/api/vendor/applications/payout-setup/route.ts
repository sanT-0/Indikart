import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../auth-helper"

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
  if (application.status !== "compliance_check") {
    res.status(400).json({ message: `Application is in ${application.status} state. Complete KYC first.` })
    return
  }

  const {
    account_holder_name,
    account_number,
    ifsc_code,
    bank_name,
    branch_name,
    account_type,
    beneficiary_email,
  } = req.body as {
    account_holder_name: string
    account_number: string
    ifsc_code: string
    bank_name: string
    branch_name: string
    account_type: "current" | "savings"
    beneficiary_email: string
  }

  // Basic validation
  if (
    !account_holder_name ||
    !account_number ||
    !ifsc_code ||
    !bank_name ||
    !branch_name ||
    !account_type ||
    !beneficiary_email
  ) {
    res.status(400).json({ message: "All bank account fields are required." })
    return
  }

  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc_code)) {
    res.status(400).json({ message: "Invalid IFSC format." })
    return
  }

  if (!/^\d{9,18}$/.test(account_number)) {
    res.status(400).json({ message: "Account number must be 9-18 digits." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any

  // Simulate RazorpayX penny drop verification
  const pennyDrop = await mockPennyDrop(account_number, ifsc_code, account_holder_name)

  if (!pennyDrop.matched) {
    res.status(400).json({
      message: "Bank account verification failed. Beneficiary name mismatch.",
      expected: pennyDrop.expected_name,
    })
    return
  }

  // Update application with bank details and move to completed
  const updated = await vendorService.updateVendorApplications({
    id: application.id,
    bank_account: {
      account_holder_name,
      account_number,
      ifsc_code,
      bank_name,
      branch_name,
      account_type,
      beneficiary_email,
    },
    status: "payout_setup",
  })

  res.json({
    application: sanitizeApplication(updated),
    penny_drop: { matched: true, beneficiary_name: pennyDrop.expected_name },
  })
}

async function mockPennyDrop(
  accountNumber: string,
  ifscCode: string,
  providedName: string
): Promise<{ matched: boolean; expected_name: string }> {
  // Simulate: in production, call RazorpayX fund_accounts/validate
  // For demo, always succeed if name is not empty
  return {
    matched: providedName.trim().length > 0,
    expected_name: providedName.trim() || "Unknown Beneficiary",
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
    bank_account: app.bank_account,
    rejection_reason: app.rejection_reason,
    gsp_response: app.gsp_response,
    created_at: app.created_at,
  }
}