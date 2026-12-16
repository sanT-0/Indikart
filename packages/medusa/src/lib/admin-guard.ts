import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAdminActor, type AdminRole } from "./admin"

// Extra gate for Medusa's built-in admin routes (our custom routes check roles
// in the handler). Reads and writes can differ, e.g. everyone reads orders but
// only ops/admin may mutate them. Pair with authenticate("user", ...) so
// auth_context is always present when this runs.
export function adminRoleGuard(read: readonly AdminRole[], write: readonly AdminRole[]) {
  return async function roleGuard(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
    const actor = await getAdminActor(req)
    if (!actor) {
      res.status(401).json({ message: "Sign in as an Indikartz operator." })
      return
    }
    const allowed = req.method === "GET" ? read : write
    if (!allowed.includes(actor.role)) {
      res.status(403).json({ message: "Your role cannot perform this action." })
      return
    }
    next()
  }
}
