import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listNotificationCentre } from "../../../lib/notification-centre"

// Supplier notifications centre. Auth comes from the /supplier/{*splat}
// matcher; rows are matched by supplier id or any known supplier email.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const supplierId = (req as any).auth_context?.actor_id as string | undefined
  if (!supplierId) {
    res.status(401).json({ message: "Sign in as a supplier." })
    return
  }
  const supplierService = req.scope.resolve("supplier") as any
  const supplier = await supplierService.retrieveSupplier(supplierId).catch(() => null)
  const accounts = (await supplierService
    .listSupplierAccounts({ supplier_id: supplierId })
    .catch(() => [])) as any[]
  const authEmail = String((req as any).auth_context?.email ?? "")
  const notifications = await listNotificationCentre(req.scope, {
    recipientTypes: ["supplier"],
    recipientIds: [supplierId],
    emails: [supplier?.email, ...accounts.map((account) => account.email), authEmail],
  })
  res.json({ notifications })
}
