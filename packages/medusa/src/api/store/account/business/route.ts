import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { cleanText as clean, isHttpUrl, normalizeCode } from "../../../../lib/account-rules"

// Business buyer profile. Any edit resets verification so an admin re-reviews it.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const companyName = clean(body.company_name, 160)
  if (!companyName) {
    res.status(400).json({ message: "Company name is required." })
    return
  }

  let country: string | null
  try {
    country = normalizeCode(body.country_code, 2)
  } catch {
    res.status(400).json({ message: "Country must be a two-letter code." })
    return
  }
  const website = clean(body.website, 200)
  if (website && !isHttpUrl(website)) {
    res.status(400).json({ message: "Website must start with http:// or https://." })
    return
  }

  const fields = {
    company_name: companyName,
    business_type: clean(body.business_type, 60),
    registration_number: clean(body.registration_number, 60),
    tax_id: clean(body.tax_id, 60),
    country_code: country,
    website,
    contact_name: clean(body.contact_name, 120),
    contact_phone: clean(body.contact_phone, 40),
    verified: false,
    verified_by: null,
    verified_at: null,
  }

  const buyer = req.scope.resolve("buyer") as any
  const [profile] = await buyer.listBuyerProfiles({ customer_id: customerId })
  if (!profile) {
    await buyer.createBuyerProfiles({ customer_id: customerId, buyer_type: "individual" })
  }
  const [existing] = await buyer.listBusinessProfiles({ customer_id: customerId })
  const business = existing
    ? await buyer.updateBusinessProfiles({ id: existing.id, ...fields })
    : await buyer.createBusinessProfiles({ customer_id: customerId, ...fields })

  res.json({ business })
}
