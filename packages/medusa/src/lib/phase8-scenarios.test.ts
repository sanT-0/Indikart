// Phase 8 acceptance tests for the documented Scenarios A–G plus admin role
// isolation. Pure helpers run directly; Medusa route handlers are loaded
// through ts-node and driven with a stubbed scope (no database needed).
import assert from "node:assert/strict"
import test from "node:test"
import { createRequire } from "node:module"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { resolveBuyerType, resolveCheckoutEstimate } from "./checkout-estimate.ts"
import { convertBreakdown, landedFeesInr, resolvePrice, validateOrderLine } from "./order-pricing.ts"
import { canAcceptQuote, validateQuotationInput } from "./rfq-rules.ts"

const requireCjs = createRequire(`${process.cwd()}/src/lib/phase8-scenarios.test.ts`)
requireCjs("ts-node").register({
  transpileOnly: true,
  compilerOptions: { module: "CommonJS", moduleResolution: "node", esModuleInterop: true },
})
const { POST: payoutRunPOST } = requireCjs("../api/admin/payouts/run/route.ts")
const { POST: modelPOST } = requireCjs("../api/admin/orders/[id]/model/route.ts")
const { POST: modelLockPOST } = requireCjs("../api/admin/orders/[id]/model/lock/route.ts")
const { acceptQuotationToOrder } = requireCjs("./rfq-service.ts")

function makeRes() {
  return {
    statusCode: 200,
    body: undefined as any,
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(body: any) {
      this.body = body
      return this
    },
  }
}

const CURRENCIES = [
  { code: "inr", rate_to_inr: 1, rate_source: "seed", rate_updated_at: "2026-12-01T00:00:00.000Z" },
  { code: "gbp", rate_to_inr: 106, rate_source: "seed", rate_updated_at: "2026-12-01T00:00:00.000Z" },
  { code: "usd", rate_to_inr: 84, rate_source: "seed", rate_updated_at: "2026-12-01T00:00:00.000Z" },
]

const COUNTRY = (over: Record<string, any> = {}) => ({
  code: "GB",
  name: "United Kingdom",
  is_active: true,
  is_export_destination: true,
  currency_code: "gbp",
  default_shipping_min_days: 4,
  default_shipping_max_days: 6,
  duty_display_text: "DDP — duties included",
  ...over,
})

const SHIPPING_RULE = (over: Record<string, any> = {}) => ({
  country_code: "GB",
  is_allowed: true,
  shipping_fee: 149900,
  handling_fee: 4900,
  duty_pct: 5,
  tax_pct: 0,
  min_days: 4,
  max_days: 6,
  ...over,
})

const PRODUCT = (id: string, amount: number, over: Record<string, any> = {}) => ({
  id,
  handle: id,
  title: `Product ${id}`,
  variants: [{ id: `var_${id}`, prices: [{ amount, currency_code: "inr" }] }],
  product_export_compliance: null,
  product_domestic_compliance: null,
  ...over,
})

const EXTENSION = (productId: string, over: Record<string, any> = {}) => ({
  product_id: productId,
  unit_code: "piece",
  moq: 1,
  max_qty_per_order: null,
  rfq_only: false,
  rfq_required_above: null,
  weight_grams: 100,
  packaging_type: "box",
  ...over,
})

function estimateScope(input: {
  country: any
  shippingRules?: any[]
  products: any[]
  extensions?: any[]
  availability?: any[]
  priceRules?: any[]
}) {
  return {
    resolve(key: string) {
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async ({ entity }: any) => ({ data: entity === "product" ? input.products : [] }),
        }
      }
      if (key === "taxonomy") {
        return {
          listTaxonomyCurrencies: async () => CURRENCIES,
          listTaxonomyCountries: async (filter: any) =>
            [input.country].filter((c: any) => c.code === filter.code),
        }
      }
      if (key === "catalog_extension") {
        return {
          listProductExtensions: async () => input.extensions ?? [],
          listProductCountryAvailabilities: async () => input.availability ?? [],
        }
      }
      if (key === "pricing_extension") {
        return { listProductPriceRules: async () => input.priceRules ?? [] }
      }
      if (key === "shipping") {
        return { listCountryShippingRules: async () => input.shippingRules ?? [] }
      }
      if (
        key === ContainerRegistrationKeys.PG_CONNECTION ||
        key === "pg_connection" ||
        key === "__pg_connection__"
      ) {
        return { raw: async () => ({ rows: [] }) }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  }
}

test("Scenario A: GB checkout resolves retail price, landed fees and GBP display total", async () => {
  const estimate = await resolveCheckoutEstimate(
    estimateScope({
      country: COUNTRY(),
      shippingRules: [SHIPPING_RULE()],
      products: [PRODUCT("prod_saffron", 99900)],
      extensions: [EXTENSION("prod_saffron")],
    }),
    { items: [{ product_id: "prod_saffron", variant_id: "var_prod_saffron", quantity: 1 }], countryCode: "GB" }
  )

  assert.equal(estimate.ok, true)
  assert.equal(estimate.blocked, false)
  assert.equal(estimate.lines[0].price_source, "retail")
  assert.equal(estimate.lines[0].unit_price, 99900)
  assert.deepEqual(estimate.breakdown.base, {
    product_total: 99900,
    shipping_total: 149900,
    handling_total: 4900,
    tax_total: 0,
    duty_estimate: 4995,
    grand_total: 259695,
  })
  assert.equal(estimate.charge_currency, "INR")
  assert.equal(estimate.display_currency.code, "GBP")
  assert.equal(estimate.fx.rate_to_inr, 106)
  assert.equal(estimate.breakdown.display.grand_total, 2450)
  assert.equal(estimate.shipping.allowed, true)
})

test("Scenario B: US multi-line cart adds one landed fee set and converts to USD", async () => {
  const estimate = await resolveCheckoutEstimate(
    estimateScope({
      country: COUNTRY({ code: "US", name: "United States", currency_code: "usd" }),
      shippingRules: [
        SHIPPING_RULE({
          country_code: "US",
          shipping_fee: 199900,
          handling_fee: 4900,
          min_days: 5,
          max_days: 7,
        }),
      ],
      products: [PRODUCT("prod_tea", 64900), PRODUCT("prod_elephant", 249900)],
      extensions: [EXTENSION("prod_tea"), EXTENSION("prod_elephant")],
    }),
    {
      items: [
        { product_id: "prod_tea", variant_id: "var_prod_tea", quantity: 2 },
        { product_id: "prod_elephant", variant_id: "var_prod_elephant", quantity: 1 },
      ],
      countryCode: "US",
    }
  )

  assert.equal(estimate.blocked, false)
  assert.equal(estimate.lines.length, 2)
  assert.equal(estimate.breakdown.base.product_total, 379700)
  assert.equal(estimate.breakdown.base.duty_estimate, 18985)
  assert.equal(estimate.breakdown.base.grand_total, 603485)
  assert.equal(estimate.display_currency.code, "USD")
  assert.equal(estimate.breakdown.display.grand_total, 7184)
  assert.equal(estimate.fx.rate_captured_at, "2026-12-01T00:00:00.000Z")
})

test("Scenario C: verified business buyers get tier pricing and RFQ routing above the limit", async () => {
  const tierRule = {
    id: "rule_tier_100",
    kind: "tier" as const,
    buyer_type: "business" as const,
    min_qty: 100,
    max_qty: null,
    unit_price: 85000,
    currency_code: "inr",
    status: "approved",
    valid_from: null,
    valid_until: null,
    variant_id: null,
  }
  const business = resolvePrice({
    retailPriceInr: 99900,
    quantity: 100,
    buyerType: "business",
    rules: [tierRule],
  })
  assert.equal(business.price_source, "tier")
  assert.equal(business.unit_price, 85000)

  const individual = resolvePrice({
    retailPriceInr: 99900,
    quantity: 100,
    buyerType: "individual",
    rules: [tierRule],
  })
  assert.equal(individual.price_source, "retail")
  assert.equal(individual.unit_price, 99900)

  assert.equal(
    validateOrderLine({ quantity: 100, rfqRequiredAbove: 1000 }).action,
    "checkout"
  )
  assert.deepEqual(validateOrderLine({ quantity: 5000, rfqRequiredAbove: 1000 }), {
    action: "rfq",
    code: "rfq_quantity",
    reason: "Orders above 1000 units need a quotation.",
  })

  const buyerScope = (verified: boolean) => ({
    resolve(key: string) {
      if (key !== "buyer") throw new Error(`Unexpected service ${key}`)
      return {
        listBuyerProfiles: async () => [{ buyer_type: "business" }],
        listBusinessProfiles: async () => [{ verified }],
      }
    },
  })
  assert.equal(await resolveBuyerType(buyerScope(true), "cus_1"), "business")
  assert.equal(await resolveBuyerType(buyerScope(false), "cus_1"), "individual")
  assert.equal(await resolveBuyerType(buyerScope(true), null), "individual")
})

test("Scenario D: quote acceptance is gated by owner, RFQ state, validity and items", async () => {
  const now = new Date("2026-12-18T10:00:00Z")
  const quoteInput = {
    items: [{ title: "Saffron", quantity: 100, unit_price: 85000 }],
    shipping_inr: 120000,
    handling_inr: 5000,
    duty_inr: 42500,
    tax_inr: 0,
    valid_until: "2026-12-31T10:00:00Z",
    delivery_min_days: 5,
    delivery_max_days: 9,
  }
  const totals = validateQuotationInput(quoteInput, now)
  assert.equal(totals.ok, true)
  if (totals.ok) {
    assert.equal(totals.totals.subtotal_inr, 8500000)
    assert.equal(totals.totals.total_inr, 8667500)
  }
  assert.equal(canAcceptQuote({ status: "submitted", valid_until: "2026-12-31T10:00:00Z" }, now).ok, true)
  assert.equal(canAcceptQuote({ status: "superseded", valid_until: "2026-12-31T10:00:00Z" }, now).ok, false)

  const state = {
    rfq: {
      id: "rfq_1",
      number: "RFQ-2026-0001",
      customer_id: "cus_1",
      contact_email: "buyer@example.com",
      contact_name: "Buyer One",
      status: "submitted",
      converted_order_id: null as string | null,
      destination_country: "AU",
      target_currency: "AUD",
      shipping_address: { country_code: "au", address_1: "1 Test St", city: "Sydney", postal_code: "2000" },
    },
    quote: {
      id: "q_1",
      rfq_id: "rfq_1",
      version: 1,
      status: "submitted",
      vendor_id: "v1",
      valid_until: "2026-12-31T10:00:00Z",
      subtotal_inr: 8500000,
      shipping_inr: 120000,
      handling_inr: 5000,
      duty_inr: 42500,
      tax_inr: 0,
      total_inr: 8667500,
      display_currency: "AUD",
      fx_rate_to_inr: 55,
      created_at: "2026-12-18T09:00:00.000Z",
    },
    quoteItems: [{ id: "qi_1", rfq_item_id: "ri_1", title: "Saffron", quantity: 100, unit_price: 85000, line_total: 8500000 }],
  }
  const events: any[] = []
  const quoteUpdates: any[] = []
  const rfqUpdates: any[] = []
  const scope = {
    resolve(key: string) {
      if (key === "rfq") {
        return {
          retrieveRfq: async (id: string) => {
            if (id !== state.rfq.id) throw new Error("not found")
            return state.rfq
          },
          retrieveQuotation: async (id: string) => {
            if (id !== state.quote.id) throw new Error("not found")
            return state.quote
          },
          listQuotationItems: async () => state.quoteItems,
          listQuotations: async () => [state.quote],
          updateQuotations: async (row: any) => {
            quoteUpdates.push(row)
            return row
          },
          updateRfqs: async (row: any) => {
            rfqUpdates.push(row)
            return row
          },
          createQuotationEvents: async (row: any) => events.push(row),
          createNotificationOutboxes: async () => undefined,
        }
      }
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async ({ entity }: any) => ({
            data:
              entity === "region"
                ? [{ id: "reg_inr", currency_code: "inr" }]
                : entity === "vendor"
                  ? []
                  : [],
          }),
        }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  }

  const wrongOwner = await acceptQuotationToOrder(scope, scope, {
    rfqId: "rfq_1",
    quotationId: "q_1",
    customerId: "cus_other",
  })
  assert.deepEqual(wrongOwner, { ok: false, status: 404, error: "RFQ not found." })

  state.rfq.converted_order_id = "order_9"
  const converted = await acceptQuotationToOrder(scope, scope, {
    rfqId: "rfq_1",
    quotationId: "q_1",
    customerId: "cus_1",
  })
  assert.equal(converted.ok, false)
  assert.equal(converted.status, 409)
  state.rfq.converted_order_id = null

  state.quote.valid_until = "2026-12-01T00:00:00Z"
  const expired = await acceptQuotationToOrder(scope, scope, {
    rfqId: "rfq_1",
    quotationId: "q_1",
    customerId: "cus_1",
  })
  assert.equal(expired.ok, false)
  assert.equal(expired.status, 409)
  assert.ok(quoteUpdates.some((row) => row.status === "expired"))
  assert.ok(events.some((row) => row.event === "quote_expired"))
  state.quote.valid_until = "2026-12-31T10:00:00Z"

  state.quoteItems = []
  const noItems = await acceptQuotationToOrder(scope, scope, {
    rfqId: "rfq_1",
    quotationId: "q_1",
    customerId: "cus_1",
  })
  assert.equal(noItems.ok, false)
  assert.equal(noItems.status, 409)
  state.quoteItems = [{ id: "qi_1", rfq_item_id: "ri_1", title: "Saffron", quantity: 100, unit_price: 85000, line_total: 8500000 }]

  // A failed order workflow must not mark the quote accepted or the RFQ converted.
  const brokenContainer = {
    resolve(key: string) {
      throw new Error(`workflow unavailable: ${key}`)
    },
  }
  const failed = await acceptQuotationToOrder(scope, brokenContainer, {
    rfqId: "rfq_1",
    quotationId: "q_1",
    customerId: "cus_1",
  })
  assert.equal(failed.ok, false)
  assert.equal(failed.status, 422)
  assert.ok(!quoteUpdates.some((row) => row.status === "accepted"))
  assert.ok(!rfqUpdates.some((row) => row.status === "converted"))
})

test("Scenario E: payout run splits commission + TDS, skips merchant-exporter orders", async () => {
  const ledgerRows: any[] = []
  const payouts: any[] = []
  const audits: any[] = []
  const scope = {
    resolve(key: string) {
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async ({ entity }: any) => ({
            data:
              entity === "order"
                ? [
                    {
                      id: "o1",
                      total: 499800,
                      items: [{ id: "li1", product_id: "p1", quantity: 2, unit_price: 249900 }],
                    },
                    {
                      id: "o2",
                      total: 100000,
                      items: [{ id: "li3", product_id: "p3", quantity: 1, unit_price: 100000 }],
                    },
                  ]
                : entity === "product"
                  ? [{ id: "p1", vendor: { id: "v1" } }, { id: "p3", vendor: { id: "v2" } }]
                  : [],
          }),
        }
      }
      if (key === "vendor") {
        return {
          listVendorShipments: async () => [
            { id: "sh1", order_id: "o1", vendor_id: "v1", status: "delivered" },
            { id: "sh2", order_id: "o2", vendor_id: "v2", status: "delivered" },
          ],
          listVendorShipmentItems: async () => [
            { shipment_id: "sh1", order_line_item_id: "li1", quantity: 2 },
            { shipment_id: "sh2", order_line_item_id: "li3", quantity: 1 },
          ],
          retrieveVendor: async (id: string) => ({
            id,
            commission_rate: id === "v1" ? 12 : 10,
          }),
        }
      }
      if (key === "order_extension") {
        return {
          listOrderBusinessModels: async () => [
            { order_id: "o1", model: "marketplace" },
            { order_id: "o2", model: "merchant_exporter" },
          ],
          listOrderFinances: async () => [
            { order_id: "o1", grand_total: 499800, currency_code: "inr" },
            { order_id: "o2", grand_total: 100000, currency_code: "inr" },
          ],
          listOrderRefunds: async () => [],
        }
      }
      if (key === "payout") {
        return {
          listPayoutLedgers: async () => [],
          listSettlementAdjustments: async () => [],
          createPayoutLedgers: async (rows: any[]) => {
            ledgerRows.push(...rows)
            return rows.map((row, i) => ({ ...row, id: `pl_${i}` }))
          },
          createVendorPayouts: async (row: any) => {
            payouts.push(row)
            return { ...row, id: "vp_1" }
          },
          updatePayoutLedgers: async () => undefined,
        }
      }
      if (key === "admin_audit") {
        return { createAdminAuditLogs: async (row: any) => audits.push(row) }
      }
      if (key === "user") {
        return {
          retrieveUser: async () => ({ id: "usr_fin", email: "finance@indikart.test", metadata: { role: "finance" } }),
        }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  }

  const res = makeRes()
  await payoutRunPOST({ method: "POST", scope, headers: {}, auth_context: { actor_id: "usr_fin" } } as any, res as any)

  assert.equal(res.statusCode, 201)
  assert.equal(ledgerRows.length, 1, "merchant-exporter orders must not create commission rows")
  assert.equal(ledgerRows[0].sale_amount, 499800)
  assert.equal(ledgerRows[0].commission_amount, 59976)
  assert.equal(ledgerRows[0].tds_amount, 4998)
  assert.equal(ledgerRows[0].net_amount, 434826)
  assert.equal(ledgerRows[0].business_model, "marketplace")
  assert.equal(payouts.length, 1)
  assert.equal(payouts[0].gross_amount, 499800)
  assert.equal(payouts[0].net_amount, 434826)
  assert.ok(audits.some((row) => row.action === "payout.run"))

  // Role isolation: ops may not run payouts.
  const opsScope = {
    resolve(key: string) {
      if (key === "user") {
        return {
          retrieveUser: async () => ({ id: "usr_ops", email: "ops@indikart.test", metadata: { role: "ops" } }),
        }
      }
      return scope.resolve(key)
    },
  }
  const opsRes = makeRes()
  await payoutRunPOST({ method: "POST", scope: opsScope, headers: {}, auth_context: { actor_id: "usr_ops" } } as any, opsRes as any)
  assert.equal(opsRes.statusCode, 403)
  assert.equal(ledgerRows.length, 1)

  const anonRes = makeRes()
  await payoutRunPOST({ method: "POST", scope, headers: {}, auth_context: {} } as any, anonRes as any)
  assert.equal(anonRes.statusCode, 401)
})

test("payout run applies open clawback adjustments to the vendor's next payout", async () => {
  const ledgerRows: any[] = []
  const payouts: any[] = []
  const appliedUpdates: any[] = []
  const adjustments = [
    { id: "adj1", vendor_id: "v1", payout_id: "vp_old", applied_payout_id: null, amount: -3000 },
    { id: "adj2", vendor_id: "v2", payout_id: "vp_old", applied_payout_id: null, amount: -500 },
    { id: "adj3", vendor_id: "v1", payout_id: "vp_old", applied_payout_id: "vp_older", amount: -700 },
  ]
  const scope = {
    resolve(key: string) {
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async ({ entity }: any) => ({
            data:
              entity === "order"
                ? [
                    {
                      id: "o1",
                      total: 100000,
                      items: [{ id: "li1", product_id: "p1", quantity: 1, unit_price: 100000 }],
                    },
                  ]
                : entity === "product"
                  ? [{ id: "p1", vendor: { id: "v1" } }]
                  : [],
          }),
        }
      }
      if (key === "vendor") {
        return {
          listVendorShipments: async () => [
            { id: "sh1", order_id: "o1", vendor_id: "v1", status: "delivered" },
          ],
          listVendorShipmentItems: async () => [
            { shipment_id: "sh1", order_line_item_id: "li1", quantity: 1 },
          ],
          retrieveVendor: async () => ({ id: "v1", commission_rate: 10 }),
        }
      }
      if (key === "order_extension") {
        return {
          listOrderBusinessModels: async () => [{ order_id: "o1", model: "marketplace" }],
          listOrderFinances: async () => [
            { order_id: "o1", grand_total: 100000, currency_code: "inr" },
          ],
          listOrderRefunds: async () => [],
        }
      }
      if (key === "payout") {
        return {
          listPayoutLedgers: async () => [],
          listSettlementAdjustments: async () => adjustments,
          updateSettlementAdjustments: async (rows: any[]) => {
            appliedUpdates.push(...rows)
            for (const row of rows) {
              const target = adjustments.find((adj) => adj.id === row.id)
              if (target) Object.assign(target, row)
            }
          },
          createPayoutLedgers: async (rows: any[]) => {
            ledgerRows.push(...rows)
            return rows.map((row, i) => ({ ...row, id: `pl_${i}` }))
          },
          createVendorPayouts: async (row: any) => {
            payouts.push(row)
            return { ...row, id: "vp_new" }
          },
          updatePayoutLedgers: async () => undefined,
        }
      }
      if (key === "admin_audit") {
        return { createAdminAuditLogs: async () => undefined }
      }
      if (key === "user") {
        return {
          retrieveUser: async () => ({
            id: "usr_fin",
            email: "finance@indikart.test",
            metadata: { role: "finance" },
          }),
        }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  }

  const res = makeRes()
  await payoutRunPOST({ method: "POST", scope, headers: {}, auth_context: { actor_id: "usr_fin" } } as any, res as any)
  assert.equal(res.statusCode, 201)
  assert.equal(ledgerRows[0].net_amount, 89000)
  assert.equal(payouts.length, 1)
  assert.equal(payouts[0].net_amount, 86000, "open v1 clawback deducted, already-applied and v2 rows ignored")
  assert.deepEqual(appliedUpdates, [{ id: "adj1", applied_payout_id: "vp_new" }])
  assert.equal(adjustments.find((a) => a.id === "adj1")?.applied_payout_id, "vp_new")
  assert.equal(adjustments.find((a) => a.id === "adj2")?.applied_payout_id, null)
})

function modelScope(input: { locked?: boolean; role?: string } = {}) {
  const state = {
    row: {
      id: "bm_1",
      order_id: "o1",
      model: "marketplace",
      status: input.locked ? "locked" : "assigned",
      assigned_by: "usr_ops",
    },
    finance: {
      id: "fin_1",
      order_id: "o1",
      business_model: "marketplace",
      seller_type: "vendor",
      settlement_responsibility: "vendor",
      grand_total: 499800,
      currency_code: "inr",
    },
    modelUpdates: [] as any[],
    history: [] as any[],
    financeUpdates: [] as any[],
    merchantFinance: [] as any[],
    statuses: [] as any[],
    audits: [] as any[],
  }
  const scope = {
    resolve(key: string) {
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async () => ({
            data: [{ id: "o1", display_id: 10, metadata: {}, items: [] }],
          }),
        }
      }
      if (key === "order_extension") {
        return {
          listOrderFinances: async () => [state.finance],
          listOrderBusinessModels: async () => [state.row],
          listPaymentRecords: async () => [],
          listOrderLineExtensions: async () => [],
          listOrderExpenses: async () => [],
          listOrderRefunds: async () => [],
          listMerchantOrderFinances: async () => state.merchantFinance,
          createMerchantOrderFinances: async (row: any) => {
            state.merchantFinance.push(row)
            return { id: "mof_1", ...row }
          },
          updateOrderBusinessModels: async (row: any) => {
            state.modelUpdates.push(row)
            Object.assign(state.row, row)
            return state.row
          },
          createOrderModelHistories: async (row: any) => state.history.push(row),
          updateOrderFinances: async (row: any) => {
            state.financeUpdates.push(row)
            Object.assign(state.finance, row)
            return state.finance
          },
          createOrderStatusHistories: async (row: any) => state.statuses.push(row),
        }
      }
      if (key === "payout") return { listPayoutLedgers: async () => [] }
      if (key === "supplier") return { listSupplierPurchaseOrders: async () => [] }
      if (key === "vendor") return { listVendors: async () => [] }
      if (key === "admin_audit") {
        return { createAdminAuditLogs: async (row: any) => state.audits.push(row) }
      }
      if (key === "user") {
        return {
          retrieveUser: async () => ({
            id: "usr_ops",
            email: "ops@indikart.test",
            metadata: { role: input.role ?? "ops" },
          }),
        }
      }
      throw new Error(`Unexpected service ${key}`)
    },
  }
  return { scope, state }
}

test("Scenario F: business model can be locked and changed only with a reason", async () => {
  const { scope, state } = modelScope({ locked: true })

  const noReason = makeRes()
  await modelPOST(
    {
      method: "POST",
      params: { id: "o1" },
      body: { model: "merchant_exporter" },
      scope,
      headers: {},
      auth_context: { actor_id: "usr_ops" },
    } as any,
    noReason as any
  )
  assert.equal(noReason.statusCode, 400)
  assert.match(String(noReason.body?.message), /reason is required/)
  assert.equal(state.modelUpdates.length, 0)

  const withReason = makeRes()
  await modelPOST(
    {
      method: "POST",
      params: { id: "o1" },
      body: { model: "merchant_exporter", reason: "Ops fix" },
      scope,
      headers: {},
      auth_context: { actor_id: "usr_ops" },
    } as any,
    withReason as any
  )
  assert.equal(withReason.statusCode, 200)
  assert.equal(state.row.model, "merchant_exporter")
  assert.equal(state.row.status, "locked", "an audited change keeps the order locked")
  assert.equal(state.history.length, 1)
  assert.equal(state.history[0].reason, "Ops fix")
  assert.ok(state.financeUpdates.some((row) => row.seller_type === "indikartz"))
  assert.equal(state.merchantFinance.length, 1)
  assert.equal(state.merchantFinance[0].gross_margin, 499800)
  assert.ok(state.statuses.some((row) => row.status === "model:merchant_exporter"))
  assert.ok(state.audits.some((row) => row.action === "order.model.change"))
})

test("Scenario F: locking a model is idempotent and restricted to admin/ops", async () => {
  const { scope, state } = modelScope()
  const res = makeRes()
  await modelLockPOST(
    {
      method: "POST",
      params: { id: "o1" },
      scope,
      headers: {},
      auth_context: { actor_id: "usr_ops" },
    } as any,
    res as any
  )
  assert.equal(res.statusCode, 200)
  assert.equal(state.row.status, "locked")
  assert.ok(state.statuses.some((row) => row.status === "model_locked:marketplace"))
  assert.ok(state.audits.some((row) => row.action === "order.model.lock"))

  const second = makeRes()
  await modelLockPOST(
    {
      method: "POST",
      params: { id: "o1" },
      scope,
      headers: {},
      auth_context: { actor_id: "usr_ops" },
    } as any,
    second as any
  )
  assert.equal(second.statusCode, 200)
  assert.equal(state.modelUpdates.length, 1, "locking twice must not rewrite the row")

  const financeScope = modelScope({ role: "finance" }).scope
  const denied = makeRes()
  await modelLockPOST(
    {
      method: "POST",
      params: { id: "o1" },
      scope: financeScope,
      headers: {},
      auth_context: { actor_id: "usr_fin" },
    } as any,
    denied as any
  )
  assert.equal(denied.statusCode, 403)
})

test("Scenario G: non-export and unverified destinations block checkout", async () => {
  const russia = await resolveCheckoutEstimate(
    estimateScope({
      country: COUNTRY({
        code: "RU",
        name: "Russia",
        is_export_destination: false,
        currency_code: "rub",
      }),
      shippingRules: [],
      products: [PRODUCT("prod_saffron", 99900)],
      extensions: [EXTENSION("prod_saffron")],
    }),
    { items: [{ product_id: "prod_saffron", quantity: 1 }], countryCode: "RU" }
  )
  assert.equal(russia.blocked, true)
  assert.equal(russia.shipping.allowed, false)
  assert.match(String(russia.message), /International shipping to Russia is not available yet/)
  assert.equal(russia.lines[0].action, "blocked")
  assert.equal(russia.lines[0].code, "destination_unavailable")

  const pendingVerification = await resolveCheckoutEstimate(
    estimateScope({
      country: COUNTRY({ code: "US", name: "United States", currency_code: "usd" }),
      shippingRules: [SHIPPING_RULE({ country_code: "US", shipping_fee: 199900 })],
      products: [PRODUCT("prod_saffron", 99900)],
      extensions: [EXTENSION("prod_saffron")],
      availability: [
        {
          product_id: "prod_saffron",
          country_code: "US",
          is_available: true,
          verification_status: "pending",
        },
      ],
    }),
    { items: [{ product_id: "prod_saffron", quantity: 1 }], countryCode: "US" }
  )
  assert.equal(pendingVerification.blocked, true)
  assert.equal(pendingVerification.lines[0].code, "destination_unavailable")
  assert.match(
    String(pendingVerification.lines[0].reason),
    /awaiting destination compliance verification/
  )
})

test("landed fees stay consistent between the estimate and the pure helper", () => {
  const breakdown = landedFeesInr(379700, {
    shipping_fee: 199900,
    handling_fee: 4900,
    duty_pct: 5,
    tax_pct: 0,
  })
  assert.equal(breakdown.grand_total, 603485)
  assert.equal(convertBreakdown(breakdown, 84).grand_total, 7184)
})
