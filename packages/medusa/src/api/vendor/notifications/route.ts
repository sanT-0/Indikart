import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listNotificationCentre } from "../../../lib/notification-centre"

// Vendor notifications centre. Auth comes from the /vendor/notifications
// matcher; rows are matched by vendor id or login email.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Sign in as a vendor." })
    return
  }
  const vendorService = req.scope.resolve("vendor") as any
  const vendor = await vendorService.retrieveVendor(vendorId).catch(() => null)
  const authEmail = String((req as any).auth_context?.email ?? "")
  const notifications = await listNotificationCentre(req.scope, {
    recipientTypes: ["vendor"],
    recipientIds: [vendorId],
    emails: [vendor?.metadata?.login_email, authEmail],
  })
  res.json({ notifications })
}
