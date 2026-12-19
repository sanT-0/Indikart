import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"
import { expireOverdueQuotations } from "../../../../lib/rfq-service"

// Manual expiry sweep (the scheduled job runs the same helper hourly).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const result = await expireOverdueQuotations(req.scope)
  await writeAudit(req, actor, {
    action: "rfq.expire_sweep",
    entity: "rfq",
    details: result,
  })
  res.json(result)
}
