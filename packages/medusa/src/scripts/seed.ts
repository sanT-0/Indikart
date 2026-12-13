import {
  createApiKeysWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createUsersWorkflow,
} from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

// Mirrors apps/storefront/lib/products.ts. Display-only fields ride in product metadata.
type SeedProduct = {
  handle: string
  title: string
  description: string
  story: string
  category: string
  vendor: string
  origin: string
  priceInr: number
  priceUsd: number
  hsCode: string
  emoji: string
  gradient: string
}

const CATALOG: SeedProduct[] = [
  { handle: "hand-carved-wooden-elephant", title: "Hand-Carved Wooden Elephant", description: "Solid sheesham wood, hand-carved by third-generation artisans.", story: "Each elephant is carved from a single block of sustainably sourced sheesham and finished with natural oils — no synthetic lacquer.", category: "Handicrafts", vendor: "Ramesh Woodworks", origin: "Rajasthan", priceInr: 249900, priceUsd: 4760, hsCode: "44201900", emoji: "🐘", gradient: "from-amber-100 to-orange-200" },
  { handle: "jaipur-block-print-throw", title: "Jaipur Block-Print Cotton Throw", description: "Hand block-printed cotton throw in indigo and madder.", story: "Printed with carved teak blocks and natural dyes — the same method Jaipur families have used for four centuries.", category: "Textiles", vendor: "Jaipur Prints", origin: "Rajasthan", priceInr: 189900, priceUsd: 3617, hsCode: "63041900", emoji: "🧵", gradient: "from-indigo-100 to-blue-200" },
  { handle: "darjeeling-first-flush-tea", title: "Darjeeling First Flush Tea", description: "100g of spring-picked muscatel black tea.", story: "Plucked in the first two weeks of spring at 2,000 m — the most prized flush of the year.", category: "Spices & Tea", vendor: "Himalayan Leaf", origin: "West Bengal", priceInr: 89900, priceUsd: 1712, hsCode: "09023000", emoji: "🍃", gradient: "from-emerald-100 to-teal-200" },
  { handle: "brass-nataraja-statue", title: "Brass Nataraja Statue", description: "Lost-wax cast brass Nataraja, 18 cm.", story: "Made by sthapathy sculptors in Swamimalai using the ancient lost-wax casting method.", category: "Handicrafts", vendor: "Swamimalai Brass", origin: "Tamil Nadu", priceInr: 549900, priceUsd: 10474, hsCode: "83062900", emoji: "🪔", gradient: "from-yellow-100 to-amber-200" },
  { handle: "ayurvedic-neem-face-wash", title: "Ayurvedic Neem Face Wash", description: "100ml gentle neem and tulsi cleanser.", story: "Cold-processed with neem, tulsi and aloe — no sulphates, no synthetic fragrance.", category: "Ayurveda", vendor: "Kaya Herbs", origin: "Kerala", priceInr: 44900, priceUsd: 855, hsCode: "33049900", emoji: "🌿", gradient: "from-lime-100 to-emerald-200" },
  { handle: "kanjivaram-silk-saree", title: "Kanjivaram Silk Saree", description: "Pure mulberry silk with a zari border.", story: "Woven on a pit loom over three weeks — each saree carries the weaver's motif signature.", category: "Textiles", vendor: "Kanchi Weaves", origin: "Tamil Nadu", priceInr: 1299900, priceUsd: 24760, hsCode: "50072000", emoji: "🥻", gradient: "from-rose-100 to-pink-200" },
  { handle: "kashmiri-saffron", title: "Kashmiri Saffron (1g)", description: "Grade A Mongra saffron threads.", story: "Hand-picked at dawn in Pampore, the saffron capital of India.", category: "Spices & Tea", vendor: "Pampore Groves", origin: "Jammu & Kashmir", priceInr: 99900, priceUsd: 1903, hsCode: "09102000", emoji: "🌺", gradient: "from-red-100 to-rose-200" },
  { handle: "terracotta-dinner-set", title: "Terracotta Dinner Set", description: "Six-piece hand-thrown terracotta set.", story: "Thrown on a kick-wheel and pit-fired — every piece is slightly, beautifully different.", category: "Home", vendor: "Kumbhar Pottery", origin: "Gujarat", priceInr: 219900, priceUsd: 4189, hsCode: "69120000", emoji: "🍽️", gradient: "from-orange-100 to-amber-200" },
  { handle: "rosewood-chess-set", title: "Rosewood Chess Set", description: "Hand-turned rosewood and boxwood pieces.", story: "Turned and polished by hand in Mysore's woodcraft quarter.", category: "Handicrafts", vendor: "Mysore Crafts", origin: "Karnataka", priceInr: 379900, priceUsd: 7236, hsCode: "95049000", emoji: "♟️", gradient: "from-stone-100 to-amber-200" },
  { handle: "organic-assam-black-tea", title: "Organic Assam Black Tea", description: "250g of malty, full-bodied CTC tea.", story: "From the flood plains of the Brahmaputra — strong, bright and built for chai.", category: "Spices & Tea", vendor: "Brahmaputra Tea", origin: "Assam", priceInr: 64900, priceUsd: 1236, hsCode: "09024000", emoji: "🫖", gradient: "from-amber-100 to-yellow-200" },
]

export default async function seed({ container }: { container: any }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const productService = container.resolve(Modules.PRODUCT)
  const vendorService = container.resolve("vendor")
  const extensionService = container.resolve("product_extension")
  const complianceService = container.resolve("export_compliance")
  const authService = container.resolve(Modules.AUTH)

  // Runtime is a default export object; the shipped .d.ts declares named exports.
  const Scrypt = ((await import("scrypt-kdf")) as any).default as {
    kdf(pass: string, params: { logN: number; r?: number; p?: number }): Promise<Uint8Array>
  }
  const hashPassword = async (plain: string) =>
    Buffer.from(await Scrypt.kdf(plain, { logN: 15, r: 8, p: 1 })).toString("base64")

  // Operator logins for apps/admin. Roles live on the Medusa user's metadata
  // (`user.metadata.role`); unknown roles fall back to "support" in the API.
  // The auth identity must carry app_metadata.user_id or /admin auth rejects it.
  const ensureOperator = async (email: string, role: string) => {
    const users = container.resolve(Modules.USER) as any
    const [existingUser] = await users.listUsers({ email })
    if (existingUser) {
      if (existingUser.metadata?.role !== role) {
        await users.updateUsers({
          id: existingUser.id,
          metadata: { ...(existingUser.metadata ?? {}), role },
        })
        logger.info(`Operator role set: ${email} → ${role}`)
      }
      return
    }

    const existingIdentity = await authService.listProviderIdentities({ entity_id: email })
    if (existingIdentity.length) return

    const { result } = await createUsersWorkflow(container).run({
      input: { users: [{ email }] },
    })
    await users.updateUsers({ id: result[0].id, metadata: { role } })
    await authService.createAuthIdentities([
      {
        app_metadata: { user_id: result[0].id },
        provider_identities: [
          {
            provider: "emailpass",
            entity_id: email,
            provider_metadata: { password: await hashPassword("supersecret") },
          },
        ],
      },
    ])
    logger.info(`Operator login created: ${email} (${role})`)
  }

  // Dev logins for the seeded vendors. Password is intentionally simple and
  // local-only; real onboarding replaces this with OTP + KYC.
  const VENDOR_PASSWORD = "Indikart@123"
  const ensureVendorLogin = async (vendorId: string, email: string) => {
    const existing = await authService.listProviderIdentities({ entity_id: email })
    if (existing.length) return
    await authService.createAuthIdentities([
      {
        app_metadata: { vendor_id: vendorId },
        provider_identities: [
          {
            provider: "emailpass",
            entity_id: email,
            provider_metadata: { password: await hashPassword(VENDOR_PASSWORD) },
          },
        ],
      },
    ])
  }

  const OPERATORS = [
    { email: "admin@indikart.test", role: "admin" },
    { email: "ops@indikart.test", role: "ops" },
    { email: "finance@indikart.test", role: "finance" },
    { email: "support@indikart.test", role: "support" },
  ]
  for (const operator of OPERATORS) await ensureOperator(operator.email, operator.role)

  // Links are idempotent-safe: a duplicate just means the row already exists.
  const safeLink = async (payload: any) => {
    try {
      await link.create(payload)
    } catch (e: any) {
      logger.debug(`Link already exists: ${e.message}`)
    }
  }

  // Sales channel: Medusa auto-creates one on first boot, so reuse whatever exists.
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  })
  const salesChannelId =
    channels[0]?.id ??
    (
      await createSalesChannelsWorkflow(container).run({
        input: { salesChannelsData: [{ name: "Default", description: "Indikart storefront" }] },
      })
    ).result[0].id

  // Regions (one per currency so both price sets resolve)
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"] })
  const regionByCurrency: Record<string, string> = {}
  for (const r of regions as any[]) {
    regionByCurrency[r.currency_code] = r.id
  }
  for (const [currency_code, name, country] of [
    ["inr", "India", "in"],
    ["usd", "United States", "us"],
  ] as const) {
    if (!regionByCurrency[currency_code]) {
      const { result } = await createRegionsWorkflow(container).run({
        input: { regions: [{ name, currency_code, countries: [country] }] },
      })
      regionByCurrency[currency_code] = result[0].id
    }
  }
  const indiaRegionId = regionByCurrency.inr

  // The built-in system payment provider must be linked to the region,
  // otherwise a payment session cannot be created at checkout.
  for (const regionId of Object.values(regionByCurrency)) {
    await safeLink({
      [Modules.REGION]: { region_id: regionId },
      [Modules.PAYMENT]: { payment_provider_id: "pp_system_default" },
    })
  }

  // Fulfillment: one shipping profile, an India service zone and a flat option.
  // Carts cannot complete without a shipping method, so this is part of the seed.
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  // Medusa ships with a "Default Shipping Profile"; reuse it.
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
        service_zones: [
          { name: "India", geo_zones: [{ type: "country", country_code: "in" }] },
        ],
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

  // A stock location must link the fulfillment set and enable the provider;
  // shipping options are rejected otherwise.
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
          prices: [{ region_id: indiaRegionId, amount: 0 }],
          rules: [{ attribute: "enabled_in_store", operator: "eq", value: "true" }],
        },
      ],
    })
  }

  // Publishable key: Medusa boots with a default key, so reuse any existing one.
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
            api_keys: [{ type: "publishable", title: "Storefront", created_by: "seed" }],
          },
        })
      ).result[0]

  // A publishable key only sees products in the sales channels it is linked to.
  await safeLink({
    [Modules.API_KEY]: { api_key_id: publishableKey.id },
    [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
  })

  const ensureVendor = async (p: SeedProduct, i: number) => {
    const [existing] = await vendorService.listVendors({ company_name: p.vendor })
    if (existing) return existing

    const vendor = await vendorService.createVendors({
      user_id: `seed_vendor_${i}`,
      company_name: p.vendor,
      // i + 10 avoids the existing Ramesh Woodworks GSTIN (…A1Z5).
      gstin: `08AAAAA0000A${i + 10}Z5`,
      pan: "AAAAA0000A",
      iec: "AAAAA0000A",
      address: { line1: p.origin, city: p.origin, state: p.origin, country: "IN" },
      bank_account: { account_holder_name: p.vendor, account_number: "0000", ifsc_code: "AAAA0000000", bank_name: "Seed Bank", branch_name: p.origin },
      kyc_status: "verified",
      commission_rate: 12,
      payout_schedule: "monthly",
      fulfillment_type: "own_inventory",
      shipping_origin: { city: p.origin, state: p.origin, country: "IN" },
      capabilities: { export_ready: true, domestic_ready: true, cod_supported: true, max_order_weight_kg: 30 },
      ratings: { avg_rating: 4.8, total_orders: 120, on_time_ship_rate: 0.96 },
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
      avg_rating: 4.8,
      total_orders: 120,
      on_time_ship_rate: 0.96,
    })
    return vendor
  }

  for (const [i, p] of CATALOG.entries()) {
    const vendor = await ensureVendor(p, i)
    const loginEmail = `vendor${i + 1}@indikart.test`
    await ensureVendorLogin(vendor.id, loginEmail)
    if (vendor.metadata?.login_email !== loginEmail) {
      await vendorService.updateVendors({
        id: vendor.id,
        metadata: { ...(vendor.metadata ?? {}), login_email: loginEmail },
      })
    }
    const metadata = { category: p.category, story: p.story, emoji: p.emoji, gradient: p.gradient, origin: p.origin }

    const { data: existing } = await query.graph({
      entity: "product",
      fields: ["id"],
      filters: { handle: p.handle },
    })
    let productId = existing[0]?.id as string | undefined

    if (!productId) {
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: p.title,
              handle: p.handle,
              description: p.description,
              status: "published",
              metadata,
              shipping_profile_id: profile.id,
              sales_channels: [{ id: salesChannelId }],
              options: [{ title: "Size", values: ["One size"] }],
              variants: [
                {
                  title: "One size",
                  sku: p.handle,
                  manage_inventory: false,
                  options: { Size: "One size" },
                  prices: [
                    { amount: p.priceInr, currency_code: "inr" },
                    { amount: p.priceUsd, currency_code: "usd" },
                  ],
                },
              ],
            },
          ],
        },
      })
      productId = result[0].id
    } else {
      await productService.updateProducts(productId, { metadata })
    }

    await safeLink({
      [Modules.PRODUCT]: { product_id: productId },
      vendor: { vendor_id: vendor.id },
    })

    await safeLink({
      [Modules.PRODUCT]: { product_id: productId },
      [Modules.FULFILLMENT]: { shipping_profile_id: profile.id },
    })

    let [exp] = await extensionService.listProductExportCompliances({ product_id: productId })
    if (!exp) {
      exp = await extensionService.createProductExportCompliances({
        product_id: productId,
        is_exportable: true,
        hs_code: p.hsCode,
        origin_country: "IN",
        export_price_adjustment: 0,
      })
    }

    let [dom] = await extensionService.listProductDomesticCompliances({ product_id: productId })
    if (!dom) {
      dom = await extensionService.createProductDomesticCompliances({
        product_id: productId,
        is_domestic: true,
        hsn_code: p.hsCode,
        gst_rate: 18,
      })
    }

    await safeLink({
      [Modules.PRODUCT]: { product_id: productId },
      product_extension: { product_export_compliance_id: exp.id },
    })
    await safeLink({
      [Modules.PRODUCT]: { product_id: productId },
      product_extension: { product_domestic_compliance_id: dom.id },
    })

    const existingHs = await complianceService.listHSCodes({ code: p.hsCode })
    if (!existingHs.length) {
      await complianceService.createHSCodes({
        code: p.hsCode,
        description: p.title,
        level: 8,
        gst_rate: 18,
        export_policy: "free",
      })
    }
  }

  logger.info("Seed complete.")
  logger.info(`Publishable key: ${publishableKey.token}`)
  logger.info("Set NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY to that value.")
}
