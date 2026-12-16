import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Public shape only: never expose gstin, pan or bank_account on the storefront.
function publicVendor(v: Record<string, any>) {
  return {
    id: v.id,
    company_name: v.company_name,
    kyc_status: v.kyc_status,
    capabilities: v.capabilities,
    ratings: v.ratings,
    shipping_origin: v.shipping_origin,
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorService = req.scope.resolve("vendor") as any
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)

  const [vendors, count] = await vendorService.listAndCountVendors(
    { kyc_status: "verified" },
    { take: limit, skip: offset }
  )

  res.json({ vendors: vendors.map(publicVendor), count, offset, limit })
}
