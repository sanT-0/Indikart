import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getVendorAuthIdentityId, getApplicationForAuthIdentity } from "../auth-helper"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const authIdentityId = await getVendorAuthIdentityId(req)
  if (!authIdentityId) {
    res.status(401).json({ message: "Not authenticated." })
    return
  }

  const application = await getApplicationForAuthIdentity(req, authIdentityId)
  if (!application) {
    res.status(404).json({ message: "Application not found." })
    return
  }
  if (application.status !== "payout_setup") {
    res.status(400).json({ message: `Complete payout setup first. Current status: ${application.status}` })
    return
  }

  const { accepted, ip_address } = req.body as {
    accepted: boolean
    ip_address?: string
  }

  if (!accepted) {
    res.status(400).json({ message: "You must accept the agreement." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  // Determine commission rate based on category
  const categoryDefaults: Record<string, number> = {
    Handicrafts: 15,
    Textiles: 18,
    "Spices & Tea": 12,
    Ayurveda: 20,
    Home: 18,
  }
  const categories = (application.business_category ?? []) as string[]
  const defaultRate = Math.min(...categories.map((c) => categoryDefaults[c] ?? 20))

  // Create the actual Vendor record
  const vendor = await vendorService.createVendors({
    user_id: authIdentityId,
    company_name: application.trade_name ?? application.legal_name,
    gstin: application.gstin!,
    pan: application.pan!,
    iec: application.iec ?? null,
    address: application.address!,
    bank_account: application.bank_account!,
    kyc_status: "verified",
    commission_rate: defaultRate,
    payout_schedule: "monthly",
    fulfillment_type: "own_inventory",
    shipping_origin: application.address!,
    capabilities: {
      export_ready: true,
      domestic_ready: true,
      cod_supported: true,
      max_order_weight_kg: 30,
    },
    ratings: { avg_rating: 0, total_orders: 0, on_time_ship_rate: 0 },
    metadata: {
      agreement_accepted_at: new Date().toISOString(),
      agreement_ip: ip_address ?? req.headers["x-forwarded-for"] ?? "unknown",
      login_email: application.email,
    },
  })

  await vendorService.createVendorCapabilities({
    vendor_id: vendor.id,
    export_ready: true,
    domestic_ready: true,
    cod_supported: true,
    max_order_weight_kg: 30,
  })

  await vendorService.createVendorRatings({
    vendor_id: vendor.id,
    avg_rating: 0,
    total_orders: 0,
    on_time_ship_rate: 0,
  })

  // Update auth identity with vendor_id so the vendor actor token includes it
  await query.graph({
    entity: "auth_identity",
    fields: ["id"],
    filters: { id: authIdentityId },
  }).then(() => {
    // The auth identity service doesn't have a direct update method exposed here
    // We'll update via the vendor's user_id which should be the auth_identity_id
    // Actually, we need to update the auth_identity's app_metadata
  })

  // Update the auth identity's app_metadata to include vendor_id
  const authModuleService = req.scope.resolve("auth") as any
  await authModuleService.updateAuthIdentities({
    id: authIdentityId,
    app_metadata: { vendor_id: vendor.id },
  })

  res.json({
    vendor: {
      id: vendor.id,
      company_name: vendor.company_name,
      commission_rate: vendor.commission_rate,
      payout_schedule: vendor.payout_schedule,
      capabilities: vendor.capabilities,
    },
    agreement: {
      accepted_at: vendor.metadata?.agreement_accepted_at,
      commission_rate: vendor.commission_rate,
      tds_rate: 10,
    },
  })
}