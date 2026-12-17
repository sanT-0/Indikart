import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { parseReplyInput, replyToTicketAsRequester } from "../../../../../lib/support-tickets"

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

// Vendor reply on their own ticket (reopens answered tickets).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const requester = await vendorRequester(req)
  if (!requester) {
    res.status(401).json({ message: "Sign in as a vendor." })
    return
  }
  const parsed = parseReplyInput((req.body ?? {}) as Record<string, unknown>)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const result = await replyToTicketAsRequester(req.scope, req.params.id, requester, parsed.body)
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.json({ ticket: result.ticket, message: result.message })
}
