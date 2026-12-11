import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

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
  try {
    const vendor = await vendorService.retrieveVendor(req.params.id)
    res.json({ vendor: publicVendor(vendor) })
  } catch {
    res.status(404).json({ message: "Vendor not found" })
  }
}
