import test from "node:test"
import assert from "node:assert/strict"
import {
  convertBreakdown,
  convertFromInr,
  landedFeesInr,
  resolvePrice,
  toInrMinor,
  validateOrderLine,
  type ResolvableRule,
} from "./order-pricing.ts"

const now = new Date("2026-12-16T00:00:00Z")
const baseRule = (over: Partial<ResolvableRule>): ResolvableRule => ({
  id: "prule_1",
  kind: "tier",
  buyer_type: "all",
  min_qty: 1,
  max_qty: null,
  unit_price: 90000,
  currency_code: "inr",
  status: "approved",
  valid_from: null,
  valid_until: null,
  variant_id: null,
  ...over,
})

test("price priority tier > wholesale > retail", () => {
  const rules = [
    baseRule({ id: "w", kind: "wholesale", min_qty: 5, unit_price: 80000 }),
    baseRule({ id: "t", kind: "tier", min_qty: 10, max_qty: 20, unit_price: 70000 }),
  ]
  const tier = resolvePrice({ retailPriceInr: 99900, quantity: 12, buyerType: "individual", rules, now })
  assert.equal(tier.price_source, "tier")
  assert.equal(tier.price_rule_id, "t")
  assert.equal(tier.unit_price, 70000)

  const wholesale = resolvePrice({ retailPriceInr: 99900, quantity: 6, buyerType: "individual", rules, now })
  assert.equal(wholesale.price_source, "wholesale")
  assert.equal(wholesale.unit_price, 80000)

  const retail = resolvePrice({ retailPriceInr: 99900, quantity: 2, buyerType: "individual", rules, now })
  assert.equal(retail.price_source, "retail")
  assert.equal(retail.unit_price, 99900)
  assert.equal(retail.price_rule_id, null)
})

test("business-only rules, validity window and most specific min_qty", () => {
  const rules = [
    baseRule({ id: "biz", buyer_type: "business", min_qty: 5, unit_price: 75000 }),
    baseRule({ id: "all1", buyer_type: "all", min_qty: 5, unit_price: 85000 }),
    baseRule({ id: "all2", buyer_type: "all", min_qty: 20, unit_price: 80000 }),
    baseRule({ id: "expired", min_qty: 5, max_qty: 50, unit_price: 1, valid_until: new Date("2026-01-01") }),
    baseRule({ id: "pending", min_qty: 5, max_qty: 50, unit_price: 2, status: "pending" }),
  ]
  const ind = resolvePrice({ retailPriceInr: 99900, quantity: 10, buyerType: "individual", rules, now })
  assert.equal(ind.price_rule_id, "all1")
  const biz = resolvePrice({ retailPriceInr: 99900, quantity: 10, buyerType: "business", rules, now })
  assert.equal(biz.price_rule_id, "biz")
  const big = resolvePrice({ retailPriceInr: 99900, quantity: 25, buyerType: "business", rules, now })
  assert.equal(big.price_rule_id, "all2")
  assert.equal(toInrMinor(100, "gbp", { gbp: 105 }), 10500)
  assert.equal(toInrMinor(100, "gbp", {}), null)
})

test("line validation order: destination, RFQ, MOQ, max, stock", () => {
  assert.equal(validateOrderLine({ quantity: 1 }).action, "checkout")
  assert.equal(
    validateOrderLine({ quantity: 1, available: false, restrictionReason: "Banned" }).code,
    "destination_unavailable"
  )
  assert.equal(validateOrderLine({ quantity: 1, rfqOnly: true }).action, "rfq")
  assert.equal(validateOrderLine({ quantity: 11, rfqRequiredAbove: 10 }).action, "rfq")
  assert.equal(validateOrderLine({ quantity: 2, moq: 5 }).code, "moq")
  assert.equal(validateOrderLine({ quantity: 6, maxQty: 5 }).code, "max_qty")
  assert.equal(validateOrderLine({ quantity: 4, stockAvailable: 3 }).code, "stock")
  assert.equal(validateOrderLine({ quantity: 3, stockAvailable: 3 }).action, "checkout")
})

test("landed breakdown and FX conversion", () => {
  const rule = { shipping_fee: 149900, handling_fee: 4900, duty_pct: 10, tax_pct: 0 }
  const b = landedFeesInr(100000, rule)
  assert.deepEqual(b, {
    product_total: 100000,
    shipping_total: 149900,
    handling_total: 4900,
    tax_total: 0,
    duty_estimate: 10000,
    grand_total: 264800,
  })
  assert.equal(convertFromInr(264800, 105), 2522)
  const display = convertBreakdown(b, 105)
  assert.equal(display.grand_total, 2522)
  const noDuty = landedFeesInr(100000, { shipping_fee: 0, handling_fee: 0, duty_pct: 0, tax_pct: 0 })
  assert.equal(noDuty.grand_total, 100000)
})
