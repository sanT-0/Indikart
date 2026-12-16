import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

export const ADMIN_ROLES = ["admin", "ops", "finance", "support"] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export type AdminActor = { id: string; email: string; role: AdminRole }

// Unknown/missing roles fall back to the least-privileged role. Seed/demo users
// carry an explicit role in `user.metadata.role`.
export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === "string" && (ADMIN_ROLES as readonly string[]).includes(value)
}

export function roleOf(user: { metadata?: Record<string, unknown> | null }): AdminRole {
  const role = user.metadata?.role
  return isAdminRole(role) ? role : "support"
}

export async function getAdminActor(req: MedusaRequest): Promise<AdminActor | null> {
  const actorId = (req as any).auth_context?.actor_id
  if (!actorId) return null
  const users = req.scope.resolve(Modules.USER) as any
  try {
    const user = await users.retrieveUser(actorId)
    return { id: user.id, email: user.email, role: roleOf(user) }
  } catch {
    return null
  }
}

// Returns the actor when allowed, otherwise writes 401/403 and returns null.
export async function requireAdminRole(
  req: MedusaRequest,
  res: MedusaResponse,
  allowed: readonly AdminRole[]
): Promise<AdminActor | null> {
  const actor = await getAdminActor(req)
  if (!actor) {
    res.status(401).json({ message: "Sign in as an Indikartz operator." })
    return null
  }
  if (!allowed.includes(actor.role)) {
    res.status(403).json({ message: "Your role cannot perform this action." })
    return null
  }
  return actor
}

export async function writeAudit(
  req: MedusaRequest,
  actor: AdminActor,
  entry: {
    action: string
    entity: string
    entity_id?: string | null
    details?: Record<string, unknown> | null
  }
): Promise<void> {
  const audit = req.scope.resolve("admin_audit") as any
  await audit.createAdminAuditLogs({
    actor_type: "user",
    actor_id: actor.id,
    actor_email: actor.email,
    role: actor.role,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entity_id ?? null,
    details: entry.details ?? null,
  })
}
