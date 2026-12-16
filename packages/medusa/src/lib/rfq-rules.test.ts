import test from "node:test"
import assert from "node:assert/strict"
import {
  canAcceptQuote,
  canTransitionOverride,
  formatRfqNumber,
  isQuoteExpired,
  parseRfqSequence,
  rfqStatusForQuote,
  validateQuotationInput,
} from "./rfq-rules.ts"

const now = new Date("2026-12-16T10:00:00Z")
const future = "2026-12-31T10:00:00Z"

test("rfq numbering formats and increments per year", () => {
  assert.equal(formatRfqNumber(1, 2026), "RFQ-2026-0001")
  assert.equal(formatRfqNumber(42, 2026), "RFQ-2026-0042")
  assert.equal(parseRfqSequence(["RFQ-2026-0001", "RFQ-2026-0007", "RFQ-2025-0099"], 2026), 8)
  assert.equal(parseRfqSequence([], 2026), 1)
})

test("quotation totals include fees and validate input", () => {
  const ok = validateQuotationInput(
    {
      items: [
        { title: "Saffron", quantity: 100, unit_price: 85000 },
        { title: "Tea", quantity: 10, unit_price: 50000 },
      ],
      shipping_inr: 120000,
      handling_inr: 5000,
      duty_inr: 42500,
      tax_inr: 0,
      valid_until: future,
      delivery_min_days: 5,
      delivery_max_days: 9,
    },
    now
  )
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.totals.subtotal_inr, 9000000)
    assert.equal(ok.totals.total_inr, 9167500)
    assert.equal(ok.totals.items[0].line_total, 8500000)
  }

  const badPrice = validateQuotationInput(
    { items: [{ quantity: 1, unit_price: 0 }], valid_until: future },
    now
  )
  assert.equal(badPrice.ok, false)

  const past = validateQuotationInput(
    { items: [{ quantity: 1, unit_price: 100 }], valid_until: "2026-12-01T00:00:00Z" },
    now
  )
  assert.equal(past.ok, false)

  const badDays = validateQuotationInput(
    {
      items: [{ quantity: 1, unit_price: 100 }],
      valid_until: future,
      delivery_min_days: 10,
      delivery_max_days: 4,
    },
    now
  )
  assert.equal(badDays.ok, false)

  const negativeFee = validateQuotationInput(
    { items: [{ quantity: 1, unit_price: 100 }], shipping_inr: -1, valid_until: future },
    now
  )
  assert.equal(negativeFee.ok, false)
})

test("quote expiry, acceptance and rfq status transitions", () => {
  assert.equal(isQuoteExpired("2026-12-15T00:00:00Z", now), true)
  assert.equal(isQuoteExpired(future, now), false)
  assert.equal(canAcceptQuote({ status: "submitted", valid_until: future }, now).ok, true)
  assert.equal(canAcceptQuote({ status: "superseded", valid_until: future }, now).ok, false)
  assert.equal(canAcceptQuote({ status: "submitted", valid_until: "2026-12-01T00:00:00Z" }, now).ok, false)
  assert.equal(rfqStatusForQuote(1), "quoted")
  assert.equal(rfqStatusForQuote(2), "negotiating")
  assert.equal(canTransitionOverride("quoted", "cancelled"), true)
  assert.equal(canTransitionOverride("quoted", "quoted"), false)
  assert.equal(canTransitionOverride("converted", "cancelled"), false)
  assert.equal(canTransitionOverride("quoted", "bogus"), false)
})
