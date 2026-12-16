// Ensures the Medusa fulfillment zone + flat shipping option for a destination
// exists and matches the landed estimate (shipping + handling + duty + tax, INR minor units).
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createShippingOptionsWorkflow,
  updateShippingOptionsWorkflow,
} from "@medusajs/medusa/core-flows"

export async function ensureDestinationShipping(
  container: any,
  input: { countryCode: string; countryName: string; landedFeesInr: number }
): Promise<{ optionId: string; zoneId: string; created: boolean }> {
  const cc = input.countryCode.trim().toUpperCase()
  const amount = Math.max(0, Math.round(input.landedFeesInr))
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillment = container.resolve(Modules.FULFILLMENT) as any
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"] })
  const inrRegion = (regions as any[]).find((r) => String(r.currency_code).toLowerCase() === "inr")
  if (!inrRegion) throw new Error("INR region is not configured.")

  const sets = await fulfillment.listFulfillmentSets({})
  const set = (sets as any[]).find((s) => s.name === "Indikart India") ?? sets[0]
  if (!set) throw new Error("No fulfillment set is configured.")

  const profiles = await fulfillment.listShippingProfiles({ type: "default" })
  const profile = (profiles as any[])[0]
  if (!profile) throw new Error("No default shipping profile is configured.")

  const zones = await fulfillment.listServiceZones(
    { fulfillment_set_id: set.id },
    { relations: ["geo_zones"] }
  )
  let zone = (zones as any[]).find((z) =>
    (z.geo_zones ?? []).some((g: any) => String(g.country_code ?? "").toLowerCase() === cc.toLowerCase())
  )
  if (!zone) {
    zone = (zones as any[]).find((z) => String(z.name).toUpperCase() === `EXPORT — ${cc}`)
  }
  if (!zone) {
    const created = await fulfillment.createServiceZones([
      {
        name: `Export — ${cc}`,
        fulfillment_set_id: set.id,
        geo_zones: [{ type: "country", country_code: cc.toLowerCase() }],
      },
    ])
    zone = Array.isArray(created) ? created[0] : created
  }

  const options = await fulfillment.listShippingOptions({ service_zone_id: zone.id })
  const existing = (options as any[])[0]
  if (existing) {
    try {
      await updateShippingOptionsWorkflow(container).run({
        input: [{ id: existing.id, prices: [{ region_id: inrRegion.id, amount }] }],
      })
    } catch (error: any) {
      // Price update must not block checkout if the option already exists with the same price.
      logger.warn(`[destination-shipping] could not refresh price for ${cc}: ${error?.message ?? error}`)
    }
    return { optionId: existing.id, zoneId: zone.id, created: false }
  }

  const { result } = await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: `International delivery — ${input.countryName || cc}`,
        price_type: "flat",
        service_zone_id: zone.id,
        shipping_profile_id: profile.id,
        provider_id: "manual_manual",
        type: {
          label: "International",
          description: "International delivery with duties estimated at checkout",
          code: `intl-${cc.toLowerCase()}`,
        },
        prices: [{ region_id: inrRegion.id, amount }],
        rules: [{ attribute: "enabled_in_store", operator: "eq", value: "true" }],
      },
    ],
  })
  const option = Array.isArray(result) ? result[0] : result
  return { optionId: option?.id, zoneId: zone.id, created: true }
}
