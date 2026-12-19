import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { retrieveTicketForRequester } from "../../../../lib/support-tickets"

const vendorRequester = async (req: MedusaRequest) => {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) return null
  const vendorService = req.scope.resolve("vendor") as any
  const vendor = await vendorService.retrieveVendor(vendorId).catch(() => null)
  const email =
    vendor?.metadata?.login_email ??
    String((req as any).auth_context?.email ?? "")
  return { type: "vendor" as const, id: vendorId, email }
}

// One vendor ticket with its message thread.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const requester = await vendorRequester(req)
  if (!requester) {
    res.status(401).json({ message: "Sign in as a vendor." })
    return
  }
  const result = await retrieveTicketForRequester(req.scope, req.params.id, requester)
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.json(result)
}
