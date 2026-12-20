import {
  createApiKeysWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createUsersWorkflow,
  deleteRegionsWorkflow,
  updateRegionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { parseBootstrapEnv } from "../lib/bootstrap-config"
import { hashPassword } from "../lib/password"

// One INR region covers India + all export destinations, matching the storefront.
const REGION_COUNTRIES = ["in", "gb", "us", "ca", "ae", "au"]

// First-run production provisioning. Unlike db:seed this creates no demo data:
// one operator login, the INR region, delivery setup and a publishable key.
// Safe to re-run; existing rows are reused and an existing login's password is
// never reset. Run: npm run db:bootstrap --workspace=@indikart/medusa
export default async function bootstrap({ container }: { container: any }) {
  const parsed = parseBootstrapEnv(process.env)
  if ("error" in parsed) throw new Error(parsed.error)
  const { adminEmail, adminPassword, adminRole } = parsed.config

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const authService = container.resolve(Modules.AUTH)
  const users = container.resolve(Modules.USER) as any
  const fulfillment = container.resolve(Modules.FULFILLMENT)

  // Operator login: role lives on user.metadata.role; the auth identity must
  // carry app_metadata.user_id or /admin auth rejects it.
  const [existingUser] = await users.listUsers({ email: adminEmail })
  let userId: string
  if (existingUser) {
    userId = existingUser.id
    if (existingUser.metadata?.role !== adminRole) {
      await users.updateUsers({
        id: userId,
        metadata: { ...(existingUser.metadata ?? {}), role: adminRole },
      })
      logger.info(`Operator role set: ${adminEmail} → ${adminRole}`)
    }
  } else {
    const { result } = await createUsersWorkflow(container).run({
      input: { users: [{ email: adminEmail }] },
    })
    userId = result[0].id
    await users.updateUsers({ id: userId, metadata: { role: adminRole } })
  }

  const existingIdentity = await authService.listProviderIdentities({ entity_id: adminEmail })
  if (!existingIdentity.length) {
    await authService.createAuthIdentities([
      {
        app_metadata: { user_id: userId },
        provider_identities: [
          {
            provider: "emailpass",
            entity_id: adminEmail,
            provider_metadata: { password: await hashPassword(adminPassword) },
          },
        ],
      },
    ])
    logger.info(`Admin login created: ${adminEmail} (${adminRole})`)
  } else {
    logger.info(`Admin login already exists: ${adminEmail} (password left unchanged)`)
  }

  const safeLink = async (payload: any) => {
    try {
      await link.create(payload)
    } catch (e: any) {
      logger.debug(`Link already exists: ${e.message}`)
    }
  }

  // Sales channel: Medusa may auto-create one on first boot; reuse it if so.
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  })
  const salesChannelId =
    channels[0]?.id ??
    (
      await createSalesChannelsWorkflow(container).run({
        input: { salesChannelsData: [{ name: "Default", description: "Indikartz storefront" }] },
      })
    ).result[0].id

  // Region: only touch existing regions when INR is missing (a country can
  // belong to one region only, so a default non-INR region must go first).
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"] })
  let indiaRegion = (regions as any[]).find((r) => r.currency_code === "inr")
  if (!indiaRegion) {
    for (const r of regions as any[]) {
      if (r.currency_code !== "inr") {
        await deleteRegionsWorkflow(container).run({ input: { ids: [r.id] } })
      }
    }
    const { result } = await createRegionsWorkflow(container).run({
      input: { regions: [{ name: "India & Export", currency_code: "inr", countries: REGION_COUNTRIES }] },
    })
    indiaRegion = result[0]
    logger.info(`Region created: India & Export (inr)`)
  } else {
    // Make sure every export market is enabled without stealing countries
    // from any other region the owner added later.
    const { data: fresh } = await query.graph({
      entity: "region",
      fields: ["id", "countries.iso_2"],
      filters: { id: indiaRegion.id },
    })
    const have = new Set<string>(
      ((fresh as any[])[0]?.countries ?? []).map((c: any) => (c.iso_2 ?? "").toLowerCase())
    )
    const missing = REGION_COUNTRIES.filter((c) => !have.has(c))
    if (missing.length) {
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: indiaRegion.id },
          update: { countries: [...have, ...missing] },
        },
      })
    }
  }
  await safeLink({
    [Modules.REGION]: { region_id: indiaRegion.id },
    [Modules.PAYMENT]: { payment_provider_id: "pp_system_default" },
  })

  // Fulfillment: default profile, India service zone, stock location and one
  // flat shipping option (carts cannot complete without a shipping method).
  let [profile] = await fulfillment.listShippingProfiles({ type: "default" })
  if (!profile) {
    ;[profile] = await fulfillment.createShippingProfiles([
      { name: "Default Shipping Profile", type: "default" },
    ])
  }

  let [fulfillmentSet] = await fulfillment.listFulfillmentSets({ name: "Indikart India" })
  if (!fulfillmentSet) {
    ;[fulfillmentSet] = await fulfillment.createFulfillmentSets([
      {
        name: "Indikart India",
        type: "shipping",
        service_zones: [{ name: "India", geo_zones: [{ type: "country", country_code: "in" }] }],
      },
    ])
  }

  let [serviceZone] = await fulfillment.listServiceZones({ fulfillment_set_id: fulfillmentSet.id })
  if (!serviceZone) {
    ;[serviceZone] = await fulfillment.createServiceZones([
      {
        name: "India",
        fulfillment_set_id: fulfillmentSet.id,
        geo_zones: [{ type: "country", country_code: "in" }],
      },
    ])
  }

  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
  })
  let location = (locations as any[]).find((l) => l.name === "Indikart Warehouse")
  if (!location) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: "Indikart Warehouse",
            address: {
              address_1: "Indikart Warehouse",
              city: "Jaipur",
              province: "Rajasthan",
              postal_code: "302001",
              country_code: "in",
            },
          },
        ],
      },
    })
    location = result[0]
  }
  await safeLink({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })
  await safeLink({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })
  await safeLink({
    [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
  })

  const existingOptions = await fulfillment.listShippingOptions({ name: "Standard delivery" })
  if (!existingOptions.length) {
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Standard delivery",
          price_type: "flat",
          service_zone_id: serviceZone.id,
          shipping_profile_id: profile.id,
          provider_id: "manual_manual",
          type: { label: "Standard", description: "3-5 working days", code: "standard" },
          prices: [{ region_id: indiaRegion.id, amount: 0 }],
          rules: [{ attribute: "enabled_in_store", operator: "eq", value: "true" }],
        },
      ],
    })
  }

  // Publishable key: reuse the default or existing key, link it to the sales
  // channel (a publishable key only sees products in its linked channels).
  const { data: keys } = await query.graph({
    entity: "api_key",
    fields: ["id", "token", "type", "title"],
    filters: { type: "publishable" },
  })
  const existingKey = keys.find((k: any) => k.title === "Storefront") ?? keys[0]
  const publishableKey = existingKey
    ? existingKey
    : (
        await createApiKeysWorkflow(container).run({
          input: {
            api_keys: [{ type: "publishable", title: "Storefront", created_by: "bootstrap" }],
          },
        })
      ).result[0]
  await safeLink({
    [Modules.API_KEY]: { api_key_id: publishableKey.id },
    [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
  })

  // The publishable token is public (sent to browsers); never log the password.
  logger.info(`Bootstrap complete. Sales channel: ${salesChannelId}`)
  console.log(`NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${publishableKey.token}`)
}
