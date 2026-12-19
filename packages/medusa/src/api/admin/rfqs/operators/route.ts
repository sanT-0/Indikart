import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { ADMIN_ROLES, requireAdminRole, roleOf } from "../../../../lib/admin"

// Operators that can be assigned to an RFQ in the admin desk.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return
  const users = req.scope.resolve(Modules.USER) as any
  const rows = (await users.listUsers({}, { take: 200 })) as any[]
  res.json({
    operators: rows
      .map((user) => ({ id: user.id, email: user.email, role: roleOf(user) }))
      .filter((user) => user.email),
  })
}
