import {
  createApiKeysWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createUsersWorkflow,
  deleteRegionsWorkflow,
  updateRegionsWorkflow,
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

  // Demo buyers + supplier for local development. Idempotent.
  const BUYER_PASSWORD = "Buyer@123"
  const customerService = container.resolve(Modules.CUSTOMER) as any
  const buyerService = container.resolve("buyer") as any
  const supplierService = container.resolve("supplier") as any

  const ensureBuyer = async (
    email: string,
    names: { first_name: string; last_name: string },
    extra: { phone?: string; company?: string; business?: Record<string, any> }
  ) => {
    const [existingCustomer] = await customerService.listCustomers({ email })
    let customer = existingCustomer
    let authIdentityId: string | null = null
    const [existingIdentity] = await authService.listProviderIdentities({ entity_id: email })
    if (!existingIdentity) {
      const [identity] = await authService.createAuthIdentities([
        {
          app_metadata: {},
          provider_identities: [
            {
              provider: "emailpass",
              entity_id: email,
              provider_metadata: { password: await hashPassword(BUYER_PASSWORD) },
            },
          ],
        },
      ])
      authIdentityId = identity.id
    }
    if (!customer) {
      customer = await customerService.createCustomers({
        email,
        first_name: names.first_name,
        last_name: names.last_name,
        phone: extra.phone ?? null,
        company_name: extra.company ?? null,
        has_account: true,
      })
    }
    if (authIdentityId) {
      await authService.updateAuthIdentities({
        id: authIdentityId,
        app_metadata: { customer_id: customer.id },
      })
    }
    const [profile] = await buyerService.listBuyerProfiles({ customer_id: customer.id })
    if (!profile) {
      await buyerService.createBuyerProfiles({
        customer_id: customer.id,
        buyer_type: "individual",
        phone: extra.phone ?? null,
        preferred_country: "IN",
        preferred_currency: "INR",
      })
    }
    if (extra.business) {
      const [business] = await buyerService.listBusinessProfiles({ customer_id: customer.id })
      if (!business) {
        await buyerService.createBusinessProfiles({
          customer_id: customer.id,
          // Demo accounts start verified so business pricing/RFQ paths are testable.
          verified: true,
          ...extra.business,
        })
      }
    }
  }

  await ensureBuyer(
    "buyer1@indikart.test",
    { first_name: "Aarav", last_name: "Mehta" },
    { phone: "+91 98765 43210" }
  )
  await ensureBuyer(
    "business1@indikart.test",
    { first_name: "Olivia", last_name: "Hart" },
    {
      phone: "+44 20 7946 0100",
      company: "Thames Spice Trading Ltd",
      business: {
        company_name: "Thames Spice Trading Ltd",
        business_type: "wholesaler",
        registration_number: "UK-09384721",
        tax_id: "GB123456789",
        country_code: "GB",
        contact_name: "Olivia Hart",
        contact_phone: "+44 20 7946 0100",
      },
    }
  )

  // Demo supplier login for apps/supplier (merchant-exporter purchase orders later).
  const SUPPLIER_PASSWORD = "Supplier@123"
  const ensureSupplier = async (email: string, companyName: string) => {
    let [supplier] = await supplierService.listSuppliers({ email })
    if (!supplier) {
      supplier = await supplierService.createSuppliers({
        company_name: companyName,
        contact_name: "Rohan Iyer",
        email,
        phone: "+91 22 5555 0100",
        pan: "AABCS1234C",
        gstin: "27AABCS1234C1Z5",
        address: "Plot 14, MIDC Industrial Area",
        city: "Mumbai",
        state: "Maharashtra",
        postal_code: "400093",
        country_code: "IN",
        status: "active",
      })
    }
    const [existingIdentity] = await authService.listProviderIdentities({ entity_id: email })
    if (!existingIdentity) {
      const [identity] = await authService.createAuthIdentities([
        {
          app_metadata: { supplier_id: supplier.id },
          provider_identities: [
            {
              provider: "emailpass",
              entity_id: email,
              provider_metadata: { password: await hashPassword(SUPPLIER_PASSWORD) },
            },
          ],
        },
      ])
      await supplierService.createSupplierAccounts({
        supplier_id: supplier.id,
        auth_identity_id: identity.id,
        email,
      })
    }
  }
  await ensureSupplier("supplier1@indikart.test", "Indikartz Partner Mills")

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

  // One INR region covers India + all export destinations, so checkout charges
  // in INR regardless of destination. Other seeded currency regions are removed
  // because Medusa only allows a country in one region.
  const REGION_COUNTRIES = ["in", "gb", "us", "ca", "ae", "au"]
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"] })
  const regionByCurrency: Record<string, string> = {}
  for (const r of regions as any[]) {
    regionByCurrency[r.currency_code] = r.id
  }
  for (const r of regions as any[]) {
    if (r.currency_code !== "inr") {
      await deleteRegionsWorkflow(container).run({ input: { ids: [r.id] } })
      delete regionByCurrency[r.currency_code]
    }
  }
  if (!regionByCurrency.inr) {
    const { result } = await createRegionsWorkflow(container).run({
      input: { regions: [{ name: "India & Export", currency_code: "inr", countries: REGION_COUNTRIES }] },
    })
    regionByCurrency.inr = result[0].id
  } else {
    await updateRegionsWorkflow(container).run({
      input: {
        selector: { id: regionByCurrency.inr },
        update: { countries: REGION_COUNTRIES },
      },
    })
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

  // Indikartz Phase 2: taxonomy, catalog extensions, pricing policy.
  const taxonomyService = container.resolve("taxonomy") as any
  const catalogService = container.resolve("catalog_extension") as any
  const pricingService = container.resolve("pricing_extension") as any

  const COUNTRIES = [
    { code: "IN", name: "India", currency_code: "inr", dial_code: "+91", is_export_destination: false, default_shipping_min_days: 2, default_shipping_max_days: 6, sort_order: 1, duty_display_text: "GST included" },
    { code: "GB", name: "United Kingdom", currency_code: "gbp", dial_code: "+44", is_export_destination: true, default_shipping_min_days: 4, default_shipping_max_days: 6, sort_order: 2, duty_display_text: "DDP — duties included" },
    { code: "US", name: "United States", currency_code: "usd", dial_code: "+1", is_export_destination: true, default_shipping_min_days: 5, default_shipping_max_days: 7, sort_order: 3, duty_display_text: "DDP — duties included" },
    { code: "CA", name: "Canada", currency_code: "cad", dial_code: "+1", is_export_destination: true, default_shipping_min_days: 5, default_shipping_max_days: 8, sort_order: 4, duty_display_text: "DDP — duties included" },
    { code: "AE", name: "United Arab Emirates", currency_code: "aed", dial_code: "+971", is_export_destination: true, default_shipping_min_days: 3, default_shipping_max_days: 5, sort_order: 5, duty_display_text: "DDP — duties included" },
    { code: "AU", name: "Australia", currency_code: "aud", dial_code: "+61", is_export_destination: true, default_shipping_min_days: 6, default_shipping_max_days: 9, sort_order: 6, duty_display_text: "DDP — duties included" },
  ]
  for (const c of COUNTRIES) {
    const [existing] = await taxonomyService.listTaxonomyCountries({ code: c.code })
    if (!existing) await taxonomyService.createTaxonomyCountries(c)
    else if (existing.currency_code !== c.currency_code.toUpperCase()) {
      await taxonomyService.updateTaxonomyCountries({
        code: c.code,
        currency_code: c.currency_code.toUpperCase(),
      })
    }
  }

  const CURRENCIES = [
    { code: "INR", name: "Indian Rupee", symbol: "₹", rate_to_inr: 1 },
    { code: "GBP", name: "British Pound", symbol: "£", rate_to_inr: 106 },
    { code: "USD", name: "US Dollar", symbol: "$", rate_to_inr: 84 },
    { code: "CAD", name: "Canadian Dollar", symbol: "CA$", rate_to_inr: 61 },
    { code: "AED", name: "UAE Dirham", symbol: "د.إ", rate_to_inr: 22.9 },
    { code: "AUD", name: "Australian Dollar", symbol: "A$", rate_to_inr: 55 },
  ]
  for (const c of CURRENCIES) {
    const [existing] = await taxonomyService.listTaxonomyCurrencies({ code: c.code })
    if (!existing) {
      await taxonomyService.createTaxonomyCurrencies({ ...c, rate_source: "manual", rate_updated_at: new Date() })
    }
  }

  const UNITS = [
    { code: "piece", name: "Piece", symbol: "pc", sort_order: 1 },
    { code: "packet", name: "Packet", symbol: "pkt", sort_order: 2 },
    { code: "box", name: "Box", symbol: "box", sort_order: 3 },
    { code: "carton", name: "Carton", symbol: "ctn", sort_order: 4 },
    { code: "set", name: "Set", symbol: "set", sort_order: 5 },
    { code: "kg", name: "Kilogram", symbol: "kg", sort_order: 6 },
    { code: "gram", name: "Gram", symbol: "g", sort_order: 7 },
    { code: "litre", name: "Litre", symbol: "L", sort_order: 8 },
    { code: "metre", name: "Metre", symbol: "m", sort_order: 9 },
  ]
  for (const u of UNITS) {
    const [existing] = await taxonomyService.listUnitOfMeasures({ code: u.code })
    if (!existing) await taxonomyService.createUnitOfMeasures(u)
  }

  const slugify = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

  const { data: allProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "title", "metadata"],
  })
  const categoryNames = ["Handicrafts", "Textiles", "Spices & Tea", "Ayurveda", "Home"]
  for (const product of allProducts as any[]) {
    const name = String(product.metadata?.category ?? "").trim()
    if (name && !categoryNames.includes(name)) categoryNames.push(name)
  }
  const categoryByName = new Map<string, any>()
  for (const [index, name] of categoryNames.entries()) {
    const slug = slugify(name) || `category-${index}`
    const [existing] = await catalogService.listCategories({ slug })
    const category = existing ?? (await catalogService.createCategories({ name, slug, sort_order: index + 1, is_active: true }))
    categoryByName.set(name, category)
  }

  for (const product of allProducts as any[]) {
    const name = String(product.metadata?.category ?? "").trim()
    const category = name ? categoryByName.get(name) : undefined
    if (category) {
      const [existingLink] = await catalogService.listProductCategoryLinks({
        product_id: product.id,
        category_id: category.id,
      })
      if (!existingLink) {
        await catalogService.createProductCategoryLinks({
          product_id: product.id,
          category_id: category.id,
        })
      }
    }
    const [existingExt] = await catalogService.listProductExtensions({ product_id: product.id })
    if (!existingExt) {
      await catalogService.createProductExtensions({
        product_id: product.id,
        unit_code: "piece",
        moq: 1,
        is_exportable: true,
        negotiated_pricing_allowed: true,
      })
    }
  }

  // Phase 4 demo path selection: 100 packets for a business buyer gets the
  // business tier; above 1,000 packets the line is routed to RFQ.
  const demoRfqProduct = (allProducts as any[]).find((p) => p.handle === "kashmiri-saffron")
  if (demoRfqProduct) {
    const [demoExt] = await catalogService.listProductExtensions({ product_id: demoRfqProduct.id })
    if (demoExt && (demoExt.unit_code !== "packet" || demoExt.rfq_required_above !== 1000)) {
      await catalogService.updateProductExtensions({
        id: demoExt.id,
        unit_code: "packet",
        rfq_required_above: 1000,
      })
    }
    const [demoTier] = await pricingService.listProductPriceRules({
      product_id: demoRfqProduct.id,
      kind: "tier",
      buyer_type: "business",
      min_qty: 100,
    })
    if (!demoTier) {
      const unitPrice = 85000
      await pricingService.createProductPriceRules({
        product_id: demoRfqProduct.id,
        variant_id: null,
        vendor_id: null,
        kind: "tier",
        buyer_type: "business",
        min_qty: 100,
        max_qty: null,
        unit_price: unitPrice,
        raw_unit_price: { value: String(unitPrice), precision: 20 },
        currency_code: "inr",
        status: "approved",
        created_by: "seed",
        reviewed_by: "seed",
        reviewed_at: new Date(),
      })
    }
  }

  const PRICING_POLICY: Record<string, any> = {
    tiers_enabled: true,
    tier_max_count: 5,
    min_tier_qty: 2,
    max_discount_pct: 40,
    negotiated_pricing_enabled: true,
    business_discount_requires_verification: true,
  }
  for (const [key, value] of Object.entries(PRICING_POLICY)) {
    const [existing] = await pricingService.listPricingPolicies({ key })
    if (!existing) await pricingService.createPricingPolicies({ key, value })
  }

  // Phase 3: manual per-country shipping/handling/duty rules (INR minor units).
  const shippingService = container.resolve("shipping") as any
  const COUNTRY_SHIPPING = [
    { country_code: "IN", is_allowed: true, shipping_fee: 0, handling_fee: 0, duty_pct: 0, tax_pct: 0, min_days: 2, max_days: 6 },
    { country_code: "GB", is_allowed: true, shipping_fee: 149900, handling_fee: 4900, duty_pct: 5, tax_pct: 0, min_days: 4, max_days: 6 },
    { country_code: "US", is_allowed: true, shipping_fee: 199900, handling_fee: 4900, duty_pct: 5, tax_pct: 0, min_days: 5, max_days: 7 },
    { country_code: "CA", is_allowed: true, shipping_fee: 179900, handling_fee: 4900, duty_pct: 5, tax_pct: 0, min_days: 5, max_days: 8 },
    { country_code: "AE", is_allowed: true, shipping_fee: 99900, handling_fee: 2900, duty_pct: 5, tax_pct: 0, min_days: 3, max_days: 5 },
    { country_code: "AU", is_allowed: true, shipping_fee: 249900, handling_fee: 4900, duty_pct: 5, tax_pct: 0, min_days: 6, max_days: 9 },
  ]
  for (const rule of COUNTRY_SHIPPING) {
    const [existing] = await shippingService.listCountryShippingRules({ country_code: rule.country_code })
    if (!existing) await shippingService.createCountryShippingRules({ ...rule, business_model: null })
  }

  logger.info("Seed complete.")
  logger.info(`Publishable key: ${publishableKey.token}`)
  logger.info("Set NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY to that value.")
}
