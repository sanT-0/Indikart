import type { MedusaRequest } from "@medusajs/framework/http"
import { createHmac, timingSafeEqual } from "node:crypto"

// Extract the verified auth identity ID from the vendor bearer token.
// Tokens are HS256 JWTs signed with the backend JWT secret.
export async function getVendorAuthIdentityId(req: MedusaRequest): Promise<string | null> {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith("Bearer ")) return null

  const token = authHeader.slice(7)
  const parts = token.split(".")
  if (parts.length !== 3) return null
  const secret = process.env.JWT_SECRET
  if (!secret) return null

  try {
    const expected = createHmac("sha256", secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest("base64url")
    const actualBuffer = Buffer.from(parts[2])
    const expectedBuffer = Buffer.from(expected)
    if (
      actualBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      return null
    }
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString())
    if (payload.actor_type && payload.actor_type !== "vendor") return null
    if (payload.exp && Number(payload.exp) * 1000 <= Date.now()) return null
    const authIdentityId = payload.auth_identity_id || payload.actor_id
    return typeof authIdentityId === "string" && authIdentityId ? authIdentityId : null
  } catch {
    return null
  }
}

// Get the application for the authenticated vendor (by auth identity ID)
export async function getApplicationForAuthIdentity(
  req: MedusaRequest,
  authIdentityId: string
) {
  const vendorService = req.scope.resolve("vendor") as any
  const [application] = await vendorService.listVendorApplications({
    user_id: authIdentityId,
  })
  return application ?? null
}
