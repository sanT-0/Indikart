import test from "node:test"
import assert from "node:assert/strict"
import { cleanText, isHttpUrl, normalizeCode } from "./account-rules.ts"

test("cleanText trims, caps length and turns blanks into null", () => {
  assert.equal(cleanText("  hello world  ", 5), "hello")
  assert.equal(cleanText("   "), null)
  assert.equal(cleanText(null), null)
})

test("normalizeCode accepts valid country/currency codes", () => {
  assert.equal(normalizeCode("gb", 2), "GB")
  assert.equal(normalizeCode(" gbp ", 3), "GBP")
  assert.equal(normalizeCode("", 2), null)
})

test("normalizeCode rejects wrong lengths and non-letters", () => {
  assert.throws(() => normalizeCode("GBR", 2), RangeError)
  assert.throws(() => normalizeCode("G1", 2), RangeError)
  assert.throws(() => normalizeCode("GB", 3), RangeError)
})

test("isHttpUrl requires http or https scheme and no spaces", () => {
  assert.equal(isHttpUrl("https://example.com"), true)
  assert.equal(isHttpUrl("http://example.com/a?b=1"), true)
  assert.equal(isHttpUrl("example.com"), false)
  assert.equal(isHttpUrl("javascript:alert(1)"), false)
  assert.equal(isHttpUrl("https://example.com/a b"), false)
})
