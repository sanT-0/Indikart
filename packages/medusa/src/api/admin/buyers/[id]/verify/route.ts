import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"

// Approve or reject a buyer's business profile. Approval upgrades the buyer
// profile to `business`; rejection leaves them as an individual buyer.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const customerId = req.params.id
  const body = (req.body ?? {}) as { action?: string; reason?: string }
  const action = body.action === "approve" || body.action === "reject" ? body.action : null
  if (!action) {
    res.status(400).json({ message: "action must be approve or reject." })
    return
  }

  const buyer = req.scope.resolve("buyer") as any
  const [business] = await buyer.listBusinessProfiles({ customer_id: customerId })
  if (!business) {
    res.status(404).json({ message: "Business profile not found for this buyer." })
    return
  }

  const verified = action === "approve"
  const updatedBusiness = await buyer.updateBusinessProfiles({
    id: business.id,
    verified,
    verified_by: actor.id,
    verified_at: verified ? new Date() : null,
  })

  const [profile] = await buyer.listBuyerProfiles({ customer_id: customerId })
  const buyerType = verified ? "business" : "individual"
  const updatedProfile = profile
    ? await buyer.updateBuyerProfiles({ id: profile.id, buyer_type: buyerType })
    : await buyer.createBuyerProfiles({ customer_id: customerId, buyer_type: buyerType })

  await writeAudit(req, actor, {
    action: verified ? "business.verify" : "business.reject",
    entity: "business_profile",
    entity_id: business.id,
    details: {
      customer_id: customerId,
      company_name: business.company_name,
      reason: typeof body.reason === "string" && body.reason.trim() ? body.reason.trim().slice(0, 500) : null,
    },
  })

  res.json({ business: updatedBusiness, profile: updatedProfile })
}
