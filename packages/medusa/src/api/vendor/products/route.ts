import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createInventoryItemsWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import { cleanText } from "../../../lib/account-rules"
import { parsePrivateDocument } from "../../../lib/private-docs"
import {
  normalizeUnitCode,
  validatePriceTier,
  type PriceTierInput,
} from "../../../lib/catalog-pricing"

const raw = (n: number) => ({ value: String(Math.round(n)), precision: 20 })

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80)

// Vendor product creator. Creates a publishable product in the vendor's own
// catalog plus the export/domestic compliance rows the storefront reads.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const body = req.body as {
    title?: string
    description?: string
    story?: string
    category?: string
    origin?: string
    hs_code?: string
    gst_rate?: number
    price_inr?: number
    price_usd?: number
    stock?: number
    thumbnail?: string
    unit_code?: string
    moq?: number
    max_qty_per_order?: number | null
    weight_grams?: number | null
    length_mm?: number | null
    width_mm?: number | null
    height_mm?: number | null
    packaging_type?: string
    packaging_notes?: string
    rfq_only?: boolean
    rfq_required_above?: number | null
    negotiated_pricing_allowed?: boolean
    countries_available?: string[]
    price_tiers?: unknown[]
    documents?: {
      kind?: string
      file_name?: string
      mime_type?: string
      content_base64?: string
    }[]
  }

  const title = String(body.title ?? "").trim()
  const description = String(body.description ?? "").trim()
  const story = String(body.story ?? "").trim()
  const category = String(body.category ?? "").trim()
  const origin = String(body.origin ?? "").trim()
  const hsCode = String(body.hs_code ?? "").trim()
  const gstRate = Number(body.gst_rate)
  const priceInr = Number(body.price_inr)
  const priceUsd = Number(body.price_usd)
  const stock = Number(body.stock ?? 0)
  const thumbnail = String(body.thumbnail ?? "").trim()

  if (title.length < 3 || title.length > 120) {
    res.status(400).json({ message: "Title must be 3-120 characters." })
    return
  }
  if (description.length < 10 || description.length > 2000) {
    res.status(400).json({ message: "Description must be 10-2000 characters." })
    return
  }
  if (!category || !origin) {
    res.status(400).json({ message: "Category and origin are required." })
    return
  }
  if (!/^\d{6,8}$/.test(hsCode)) {
    res.status(400).json({ message: "HS code must be 6-8 digits." })
    return
  }
  if (![0, 5, 12, 18, 28].includes(gstRate)) {
    res.status(400).json({ message: "GST rate must be 0, 5, 12, 18 or 28." })
    return
  }
  if (!Number.isFinite(priceInr) || priceInr <= 0 || !Number.isFinite(priceUsd) || priceUsd <= 0) {
    res.status(400).json({ message: "Both INR and USD prices must be greater than zero." })
    return
  }
  if (!Number.isInteger(stock) || stock < 0) {
    res.status(400).json({ message: "Stock must be a whole number of zero or more." })
    return
  }

  let unitCode: string
  try {
    unitCode = normalizeUnitCode(body.unit_code ?? "piece")
  } catch (e: any) {
    res.status(400).json({ message: e.message })
    return
  }
  const intField = (value: unknown, label: string, min: number, nullable: boolean): number | null => {
    if (nullable && (value === undefined || value === null || value === "")) return null
    const n = Number(value)
    if (!Number.isInteger(n) || n < min) throw new RangeError(`${label} must be a whole number of at least ${min}.`)
    return n
  }
  let moq: number
  let maxQty: number | null
  let weightGrams: number | null
  let lengthMm: number | null
  let widthMm: number | null
  let heightMm: number | null
  let rfqAbove: number | null
  const tiers: PriceTierInput[] = []
  try {
    moq = intField(body.moq ?? 1, "MOQ", 1, false) as number
    maxQty = intField(body.max_qty_per_order, "Max quantity per order", moq, true)
    weightGrams = intField(body.weight_grams, "Weight", 0, true)
    lengthMm = intField(body.length_mm, "Length", 0, true)
    widthMm = intField(body.width_mm, "Width", 0, true)
    heightMm = intField(body.height_mm, "Height", 0, true)
    rfqAbove = intField(body.rfq_required_above, "RFQ threshold", 1, true)
  } catch (e: any) {
    res.status(400).json({ message: e.message })
    return
  }
  if (maxQty !== null && maxQty < moq) {
    res.status(400).json({ message: "Max quantity must be at least the MOQ." })
    return
  }
  if (Array.isArray(body.price_tiers) && body.price_tiers.length) {
    if (body.price_tiers.length > 20) {
      res.status(400).json({ message: "At most 20 price tiers can be added at once." })
      return
    }
    for (const input of body.price_tiers) {
      const parsed = validatePriceTier(input)
      if (!parsed.ok) {
        res.status(400).json({ message: parsed.error })
        return
      }
      tiers.push(parsed.value)
    }
  }

  const parsedDocs: { kind: string; row: { file_name: string; mime_type: string; size_bytes: number; content_base64: string } }[] = []
  if (body.documents !== undefined) {
    if (!Array.isArray(body.documents) || body.documents.length > 10) {
      res.status(400).json({ message: "At most 10 compliance documents can be attached." })
      return
    }
    for (const doc of body.documents) {
      const parsed = parsePrivateDocument(doc)
      if (!parsed.ok) {
        res.status(400).json({ message: parsed.error })
        return
      }
      parsedDocs.push({
        kind: cleanText(doc?.kind, 40) ?? "other",
        row: parsed.row,
      })
    }
  }

  const earlyTaxonomy = req.scope.resolve("taxonomy") as any
  const earlyPricing = req.scope.resolve("pricing_extension") as any
  const [knownUnit] = await earlyTaxonomy.listUnitOfMeasures({ code: unitCode })
  if (!knownUnit) {
    res.status(400).json({ message: "Unknown unit of measure." })
    return
  }
  if (tiers.length) {
    const [globalPolicy] = await earlyPricing.listPricingPolicies({ key: "tiers_enabled" })
    if (globalPolicy && globalPolicy.value === false) {
      res.status(400).json({ message: "Tier pricing is disabled." })
      return
    }
    const [vendorPolicy] = await earlyPricing.listVendorPricingPolicies({ vendor_id: vendorId })
    if (vendorPolicy && vendorPolicy.can_offer_tiers === false) {
      res.status(400).json({ message: "Your account cannot offer tier pricing." })
      return
    }
    if (vendorPolicy?.tier_max_count != null && tiers.length > Number(vendorPolicy.tier_max_count)) {
      res.status(400).json({ message: `At most ${vendorPolicy.tier_max_count} tiers are allowed on a product.` })
      return
    }
  }

  const vendorService = req.scope.resolve("vendor") as any
  const vendor = await vendorService.retrieveVendor(vendorId)
  if (vendor.kyc_status !== "verified") {
    res.status(403).json({ message: "KYC must be verified before adding products." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const link = req.scope.resolve(ContainerRegistrationKeys.LINK)
  const fulfillment = req.scope.resolve(Modules.FULFILLMENT) as any
  const extensionService = req.scope.resolve("product_extension") as any
  const complianceService = req.scope.resolve("export_compliance") as any
  const taxonomyService = req.scope.resolve("taxonomy") as any
  const catalogService = req.scope.resolve("catalog_extension") as any
  const pricingService = req.scope.resolve("pricing_extension") as any

  const [profile] = await fulfillment.listShippingProfiles({ type: "default" })
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id"],
  })
  const salesChannelId = (channels as any[])[0]?.id

  let handle = slugify(title) || `product-${Date.now().toString(36)}`
  const { data: taken } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { handle },
  })
  if ((taken as any[]).length) handle = `${handle}-${Date.now().toString(36)}`

  // Stock is tracked in the warehouse stock location the seed creates.
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id"],
  })
  const locationId = (locations as any[])[0]?.id
  let inventoryItemId: string | undefined
  if (locationId) {
    const { result: items } = await createInventoryItemsWorkflow(req.scope).run({
      input: {
        items: [
          {
            sku: handle,
            title,
            location_levels: [{ location_id: locationId, stocked_quantity: stock }],
          },
        ],
      },
    })
    inventoryItemId = items[0].id
  }

  const { result } = await createProductsWorkflow(req.scope).run({
    input: {
      products: [
        {
          title,
          handle,
          description,
          status: "draft",
          thumbnail: thumbnail || undefined,
          metadata: { category, story, origin, created_by_vendor: vendorId },
          shipping_profile_id: profile.id,
          sales_channels: salesChannelId ? [{ id: salesChannelId }] : [],
          options: [{ title: "Size", values: ["One size"] }],
          variants: [
            {
              title: "One size",
              sku: handle,
              manage_inventory: Boolean(inventoryItemId),
              inventory_items: inventoryItemId
                ? [{ inventory_item_id: inventoryItemId, required_quantity: 1 }]
                : undefined,
              options: { Size: "One size" },
              prices: [
                { amount: Math.round(priceInr * 100), currency_code: "inr" },
                { amount: Math.round(priceUsd * 100), currency_code: "usd" },
              ],
            },
          ],
        },
      ],
    },
  })
  const productId = result[0].id

  // Link the product to the taxonomy category (create it if the name is new).
  const catalogForCategory = req.scope.resolve("catalog_extension") as any
  let [categoryRow] = await catalogForCategory.listCategories({ name: category })
  if (!categoryRow) {
    const slug = slugify(category) || `category-${Date.now().toString(36)}`
    const [sameSlug] = await catalogForCategory.listCategories({ slug })
    if (sameSlug) categoryRow = sameSlug
    else categoryRow = await catalogForCategory.createCategories({ name: category, slug, is_active: true })
  }
  await catalogForCategory.createProductCategoryLinks({
    product_id: productId,
    category_id: categoryRow.id,
  })

  const safeLink = async (payload: any) => {
    try {
      await link.create(payload)
    } catch (e: any) {
      // The link may already exist; surface anything else so it isn't lost.
      console.error("[vendor/products] link failed:", e.message)
    }
  }
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    vendor: { vendor_id: vendorId },
  })
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    [Modules.FULFILLMENT]: { shipping_profile_id: profile.id },
  })

  const exp = await extensionService.createProductExportCompliances({
    product_id: productId,
    is_exportable: true,
    hs_code: hsCode,
    origin_country: "IN",
    export_price_adjustment: 0,
  })
  const dom = await extensionService.createProductDomesticCompliances({
    product_id: productId,
    is_domestic: true,
    hsn_code: hsCode,
    gst_rate: gstRate,
  })
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    product_extension: { product_export_compliance_id: exp.id },
  })
  await safeLink({
    [Modules.PRODUCT]: { product_id: productId },
    product_extension: { product_domestic_compliance_id: dom.id },
  })

  // Phase 2: product extension, destination availability, private docs and pending tiers.
  // Unknown platforms: taxonomy-backed unit and destination rows.
  await catalogService.createProductExtensions({
    product_id: productId,
    unit_code: unitCode,
    moq,
    max_qty_per_order: maxQty,
    weight_grams: weightGrams,
    length_mm: lengthMm,
    width_mm: widthMm,
    height_mm: heightMm,
    packaging_type: cleanText(body.packaging_type, 80),
    packaging_notes: cleanText(body.packaging_notes, 500),
    rfq_only: Boolean(body.rfq_only),
    rfq_required_above: rfqAbove,
    negotiated_pricing_allowed: body.negotiated_pricing_allowed !== false,
    is_exportable: true,
  })

  const destinations = await taxonomyService.listTaxonomyCountries({
    is_active: true,
    is_export_destination: true,
  })
  const selected =
    Array.isArray(body.countries_available) && body.countries_available.length
      ? new Set(body.countries_available.map((code) => String(code).toUpperCase()))
      : Array.isArray(body.countries_available)
        ? new Set<string>()
        : null
  for (const country of destinations as any[]) {
    if (!selected || selected.has(country.code)) {
      await catalogService.createProductCountryAvailabilities({
        product_id: productId,
        country_code: country.code,
        is_available: true,
        lead_days:
          country.default_shipping_max_days ?? null,
        updated_by: vendorId,
      })
    }
  }
  if (selected) {
    // Explicit exclusions for destinations the vendor did not pick.
    for (const country of destinations as any[]) {
      if (!selected.has(country.code)) {
        await catalogService.createProductCountryAvailabilities({
          product_id: productId,
          country_code: country.code,
          is_available: false,
          restriction_reason: "Not offered in this destination",
          updated_by: vendorId,
        })
      }
    }
  }

  for (const doc of parsedDocs) {
    await catalogService.createProductDocuments({
      product_id: productId,
      vendor_id: vendorId,
      kind: doc.kind,
      file_key: "private://product-document",
      file_name: doc.row.file_name,
      mime_type: doc.row.mime_type,
      size_bytes: doc.row.size_bytes,
      content_base64: doc.row.content_base64,
      is_private: true,
      uploaded_by: vendorId,
    })
  }

  if (tiers.length) {
    for (const tier of tiers) {
      await pricingService.createProductPriceRules({
        product_id: productId,
        variant_id: result[0].variants?.[0]?.id ?? null,
        vendor_id: vendorId,
        kind: tier.kind,
        buyer_type: tier.buyer_type,
        min_qty: tier.min_qty,
        max_qty: tier.max_qty,
        unit_price: tier.unit_price,
        raw_unit_price: raw(tier.unit_price),
        currency_code: tier.currency_code,
        valid_from: tier.valid_from,
        valid_until: tier.valid_until,
        status: "pending",
        created_by: vendorId,
      })
    }
  }

  const [existingHs] = await complianceService.listHSCodes({ code: hsCode })
  if (!existingHs) {
    await complianceService.createHSCodes({
      code: hsCode,
      description: title,
      level: hsCode.length,
      gst_rate: gstRate,
      export_policy: "free",
    })
  }

  res.status(201).json({ product: { id: productId, title, handle } })
}
