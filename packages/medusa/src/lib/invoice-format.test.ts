import test from "node:test"
import assert from "node:assert/strict"
import { documentNumber, fiscalYear, normalizeState } from "./invoice-format.ts"

test("fiscalYear starts in April", () => {
  assert.equal(fiscalYear(new Date(2026, 3, 1)), "2026-27")
  assert.equal(fiscalYear(new Date(2026, 2, 31)), "2025-26")
  assert.equal(fiscalYear(new Date(2026, 11, 13)), "2026-27")
})

test("documentNumber is prefixed per kind and zero padded", () => {
  const date = new Date(2026, 11, 13)
  assert.equal(documentNumber("gst", date, 42), "INV/2026-27/000042")
  assert.equal(documentNumber("commercial", date, 7), "CI/2026-27/000007")
  assert.equal(documentNumber("packing", date, 1), "PL/2026-27/000001")
})

test("normalizeState maps codes and names, passes unknowns through", () => {
  assert.equal(normalizeState("TN"), "tamil nadu")
  assert.equal(normalizeState("Delhi"), "delhi")
  assert.equal(normalizeState("  Karnataka "), "karnataka")
  assert.equal(normalizeState("Somewhere"), "somewhere")
})
