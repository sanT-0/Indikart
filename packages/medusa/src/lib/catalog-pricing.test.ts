import test from "node:test"
import assert from "node:assert/strict"
import { isProductAvailable, isRuleActive, normalizeUnitCode, validatePriceTier } from "./catalog-pricing.ts"

test("validatePriceTier normalizes valid tiers", () => {
  const result = validatePriceTier({
    kind: "wholesale",
    buyer_type: "business",
    min_qty: 10,
    max_qty: 49,
    unit_price: 199.5,
    currency_code: "USD",
    valid_from: "2026-01-01",
    valid_until: "2026-12-31",
  })
  assert.equal(result.ok, true)
  if (result.ok) {
    assert.equal(result.value.currency_code, "usd")
    assert.equal(result.value.min_qty, 10)
    assert.equal(result.value.max_qty, 49)
    assert.ok(result.value.valid_from instanceof Date)
  }
})

test("validatePriceTier rejects bad quantities, prices, dates and codes", () => {
  const base = { min_qty: 5, unit_price: 10, currency_code: "inr" }
  assert.equal(validatePriceTier({ ...base, min_qty: 0 }).ok, false)
  assert.equal(validatePriceTier({ ...base, max_qty: 4 }).ok, false)
  assert.equal(validatePriceTier({ ...base, unit_price: -1 }).ok, false)
  assert.equal(validatePriceTier({ ...base, currency_code: "RUPEE" }).ok, false)
  assert.equal(validatePriceTier({ ...base, valid_from: "nope" }).ok, false)
  assert.equal(
    validatePriceTier({ ...base, valid_from: "2026-06-01", valid_until: "2026-05-01" }).ok,
    false
  )
  assert.equal(validatePriceTier({ ...base, buyer_type: "vip" }).ok, false)
})

test("isRuleActive respects status and validity window", () => {
  const now = new Date("2026-06-15T00:00:00Z")
  assert.equal(isRuleActive({ status: "pending" }, now), false)
  assert.equal(isRuleActive({ status: "approved" }, now), true)
  assert.equal(isRuleActive({ status: "approved", valid_from: "2026-07-01" }, now), false)
  assert.equal(isRuleActive({ status: "approved", valid_until: "2026-06-01" }, now), false)
  assert.equal(
    isRuleActive({ status: "approved", valid_from: "2026-01-01", valid_until: "2026-12-31" }, now),
    true
  )
})

test("isProductAvailable hides only explicit exclusions", () => {
  const rows = [
    { country_code: "GB", is_available: false },
    { country_code: "US", is_available: true },
  ]
  assert.equal(isProductAvailable(rows, "gb"), false)
  assert.equal(isProductAvailable(rows, "US"), true)
  assert.equal(isProductAvailable(rows, "AE"), true)
  assert.equal(isProductAvailable(rows, null), true)
})

test("normalizeUnitCode accepts and rejects codes", () => {
  assert.equal(normalizeUnitCode(" Piece "), "piece")
  assert.equal(normalizeUnitCode("kg_net"), "kg_net")
  assert.throws(() => normalizeUnitCode("x"), RangeError)
  assert.throws(() => normalizeUnitCode("bad code!"), RangeError)
})

test("isProductAvailable requires admin verification for destination rows", () => {
  const country = "US"
  assert.equal(isProductAvailable([], country), true)
  assert.equal(
    isProductAvailable([{ country_code: "us", is_available: true, verification_status: "pending" }], country),
    false
  )
  assert.equal(
    isProductAvailable([{ country_code: "US", is_available: true, verification_status: "rejected" }], country),
    false
  )
  assert.equal(
    isProductAvailable([{ country_code: "us", is_available: true, verification_status: "verified" }], country),
    true
  )
  assert.equal(
    isProductAvailable([{ country_code: "US", is_available: false, verification_status: "verified" }], country),
    false
  )
})
