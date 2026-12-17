import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { cleanText } from "../../../../../lib/account-rules"

const KYC_STATUSES = ["pending", "verified", "rejected", "expired"] as const

// Operator review of a vendor's KYC state (audited).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const vendorService = req.scope.resolve("vendor") as any
  let vendor: any
  try {
    vendor = await vendorService.retrieveVendor(req.params.id)
  } catch {
    res.status(404).json({ message: "Vendor not found." })
    return
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const status = String(body.status ?? "")
  if (!(KYC_STATUSES as readonly string[]).includes(status)) {
    res.status(400).json({ message: "KYC status must be pending, verified, rejected or expired." })
    return
  }
  const reason = cleanText(body.reason, 300)

  const saved = await vendorService.updateVendors({ id: vendor.id, kyc_status: status })
  await writeAudit(req, actor, {
    action: "vendor.kyc_status",
    entity: "vendor",
    entity_id: vendor.id,
    details: { before: vendor.kyc_status, after: status, reason: reason ?? null },
  })
  res.json({ ok: true, vendor: { id: saved.id, kyc_status: saved.kyc_status } })
}
