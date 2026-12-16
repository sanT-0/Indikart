import type { MedusaRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Extract auth identity ID from the bearer token (vendor actor)
export async function getVendorAuthIdentityId(req: MedusaRequest): Promise<string | null> {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith("Bearer ")) {
    console.log("[auth-helper] No Bearer token")
    return null
  }

  const token = authHeader.slice(7)

  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString())
    console.log("[auth-helper] JWT payload:", JSON.stringify(payload).slice(0, 200))
    // For vendor actor, actor_id is the Vendor record ID (empty if no Vendor exists yet).
    // Use auth_identity_id instead, which is always present.
    const authIdentityId = payload.auth_identity_id || payload.actor_id
    if (authIdentityId) {
      console.log("[auth-helper] Using auth_identity_id:", authIdentityId)
      return authIdentityId
    }
  } catch (e) {
    console.log("[auth-helper] JWT decode error:", e)
    return null
  }
  return null
}

// Get the application for the authenticated vendor (by auth identity ID)
export async function getApplicationForAuthIdentity(
  req: MedusaRequest,
  authIdentityId: string
) {
  const vendorService = req.scope.resolve("vendor") as any
  console.log("[auth-helper] Looking up application for user_id:", authIdentityId)
  const [application] = await vendorService.listVendorApplications({
    user_id: authIdentityId,
  })
  console.log("[auth-helper] Found application:", application ? { id: application.id, status: application.status } : null)
  return application
}