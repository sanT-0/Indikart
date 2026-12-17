import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createTicketForRequester, listTicketsForRequester, parseTicketInput } from "../../../lib/support-tickets"

// Vendor support tickets. Vendor auth comes from the /vendor/{*splat} matcher.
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

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const requester = await vendorRequester(req)
  if (!requester) {
    res.status(401).json({ message: "Sign in as a vendor." })
    return
  }
  const tickets = await listTicketsForRequester(req.scope, requester)
  res.json({ tickets })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const requester = await vendorRequester(req)
  if (!requester) {
    res.status(401).json({ message: "Sign in as a vendor." })
    return
  }
  const parsed = parseTicketInput((req.body ?? {}) as Record<string, unknown>)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const result = await createTicketForRequester(req.scope, requester, parsed.input)
  if (!result.ok) {
    res.status(result.status).json({ message: result.error })
    return
  }
  res.status(201).json({ ticket: result.ticket, message: result.message })
}
