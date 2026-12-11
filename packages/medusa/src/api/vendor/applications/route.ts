import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Step 1: Register - creates an auth identity + vendor application (status: started)
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { email, password, phone, referral_code } = req.body as {
    email: string
    password: string
    phone?: string
    referral_code?: string
  }

  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required." })
    return
  }

  // Call the auth register endpoint directly using the request's host
  const backendUrl = `${req.protocol}://${req.get("host")}`
  const authRes = await fetch(`${backendUrl}/auth/vendor/emailpass/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  const authData = (await authRes.json().catch(() => ({}))) as { token?: string; message?: string }
  if (!authRes.ok || !authData.token) {
    res.status(400).json({ message: authData.message || "Could not create account." })
    return
  }

  // Get the auth identity from the token via provider identity
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: identities } = await query.graph({
    entity: "auth_identity",
    fields: ["id", "provider_identities.entity_id"],
    filters: { provider_identities: { entity_id: email, provider: "emailpass" } },
  })
  const userId = identities[0]?.id
  if (!userId) {
    res.status(500).json({ message: "Auth identity not found after registration." })
    return
  }
  const vendorService = req.scope.resolve("vendor") as any

  // Check if application already exists
  const [existing] = await vendorService.listVendorApplications({ user_id: userId })
  if (existing) {
    res.status(409).json({ message: "Application already exists for this account." })
    return
  }

  const application = await vendorService.createVendorApplications({
    user_id: userId,
    email,
    phone: phone ?? null,
    status: "started",
    metadata: { referral_code: referral_code ?? null },
  })

  res.status(201).json({ application: sanitizeApplication(application) })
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
    created_at: app.created_at,
  }
}