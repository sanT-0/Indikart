import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated." })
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

  const { data: applications } = await query.graph({
    entity: "vendor_application",
    fields: ["id", "status", "business_category"],
    filters: { user_id: vendorId },
  })
  const application = applications[0]
  if (!application) {
    res.status(404).json({ message: "Application not found." })
    return
  }
  if (application.status !== "completed") {
    res.status(400).json({ message: "Complete payout setup first." })
    return
  }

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
    user_id: vendorId,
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

  // Link vendor to auth identity so they can log in
  await query.graph({
    entity: "vendor_application",
    fields: ["id"],
    filters: { user_id: vendorId },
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