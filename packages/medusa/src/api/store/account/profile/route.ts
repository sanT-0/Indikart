import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { cleanText, normalizeCode } from "../../../../lib/account-rules"

function customerIdOf(req: MedusaRequest): string | null {
  const id = (req as any).auth_context?.actor_id
  return typeof id === "string" && id ? id : null
}

// Buyer profile extension (buyer type, preferences) + business profile.
// Core fields (name, email, addresses) go through Medusa's /store/customers/me.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = customerIdOf(req)
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const buyer = req.scope.resolve("buyer") as any
  const [profile] = await buyer.listBuyerProfiles({ customer_id: customerId })
  const [business] = await buyer.listBusinessProfiles({ customer_id: customerId })

  res.json({
    profile: profile ?? {
      customer_id: customerId,
      buyer_type: "individual",
      phone: null,
      preferred_country: null,
      preferred_currency: null,
    },
    business: business ?? null,
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = customerIdOf(req)
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  let country: string | null
  let currency: string | null
  try {
    country = normalizeCode(body.preferred_country, 2)
    currency = normalizeCode(body.preferred_currency, 3)
  } catch {
    res.status(400).json({ message: "Country must be 2 letters and currency 3 letters." })
    return
  }
  const phone = cleanText(body.phone, 40)

  const buyer = req.scope.resolve("buyer") as any
  const [existing] = await buyer.listBuyerProfiles({ customer_id: customerId })
  const profile = existing
    ? await buyer.updateBuyerProfiles({ id: existing.id, phone, preferred_country: country, preferred_currency: currency })
    : await buyer.createBuyerProfiles({
        customer_id: customerId,
        buyer_type: "individual",
        phone,
        preferred_country: country,
        preferred_currency: currency,
      })

  res.json({ profile })
}
