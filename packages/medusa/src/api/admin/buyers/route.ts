import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../lib/admin"

// Operator list of buyers with their buyer/business profile state.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support"]))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const buyer = req.scope.resolve("buyer") as any

  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name", "last_name", "phone", "company_name", "created_at"],
  })
  const profiles = await buyer.listBuyerProfiles({}, { take: 5000 })
  const businesses = await buyer.listBusinessProfiles({}, { take: 5000 })
  const profileBy = new Map<string, any>((profiles as any[]).map((p) => [p.customer_id, p]))
  const businessBy = new Map<string, any>((businesses as any[]).map((b) => [b.customer_id, b]))

  const buyers = (customers as any[])
    .map((customer) => {
      const profile = profileBy.get(customer.id)
      const business = businessBy.get(customer.id)
      return {
        id: customer.id,
        email: customer.email,
        first_name: customer.first_name,
        last_name: customer.last_name,
        phone: profile?.phone ?? customer.phone,
        company_name: business?.company_name ?? customer.company_name,
        buyer_type: profile?.buyer_type ?? "individual",
        preferred_country: profile?.preferred_country ?? null,
        preferred_currency: profile?.preferred_currency ?? null,
        business: business
          ? {
              id: business.id,
              company_name: business.company_name,
              business_type: business.business_type,
              registration_number: business.registration_number,
              tax_id: business.tax_id,
              country_code: business.country_code,
              website: business.website,
              contact_name: business.contact_name,
              contact_phone: business.contact_phone,
              verified: business.verified,
              verified_at: business.verified_at,
            }
          : null,
        created_at: customer.created_at,
      }
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  res.json({ buyers, count: buyers.length })
}
