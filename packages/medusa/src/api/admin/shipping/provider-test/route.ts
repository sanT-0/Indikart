import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"
import {
  getShipmentProvider,
  listShipmentProviders,
  parseProviderTestInput,
  ProviderNotConfiguredError,
} from "../../../../lib/shipment-providers"

// Run a shipment provider driver end to end (rates → label → tracking) so ops
// can verify adapter wiring before live carrier credentials exist. Audited.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  res.json({ providers: listShipmentProviders() })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const parsed = parseProviderTestInput(req.body ?? {})
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const { provider, country_code, weight_kg, service_level } = parsed.input

  try {
    const driver = getShipmentProvider(provider)
    if (!driver.configured) {
      res.status(400).json({ message: new ProviderNotConfiguredError(provider).message })
      return
    }
    const rates = await driver.getRates({ country_code, weight_kg, service_level })
    const trackingNumber = `TEST-${country_code}-${Date.now()}`
    const label = await driver.createLabel({
      shipment_id: "provider-test",
      carrier: provider,
      tracking_number: trackingNumber,
    })
    const tracking = await driver.track({ carrier: provider, tracking_number: trackingNumber })

    await writeAudit(req, actor, {
      action: "shipping.provider.test",
      entity: "shipment_provider",
      entity_id: provider,
      details: { country_code, weight_kg, service_level: service_level ?? null, quotes: rates.length },
    })

    res.json({ provider, country_code, weight_kg, rates, label, tracking })
  } catch (err: any) {
    res.status(400).json({ message: err?.message ?? "Provider test failed." })
  }
}
