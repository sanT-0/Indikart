import test from "node:test"
import assert from "node:assert/strict"
import {
  defaultExportChecklist,
  exportChecklistComplete,
  nextExportStatus,
  normalizeExportChecklist,
  parseCustomsStatus,
  parseExceptionInput,
  parseExceptionResolution,
} from "./export-operations.ts"

test("export checklist normalizes booleans and requires every item", () => {
  assert.deepEqual(normalizeExportChecklist(null), defaultExportChecklist())
  assert.equal(exportChecklistComplete(defaultExportChecklist()), false)

  const partial = normalizeExportChecklist({
    commercial_invoice: true,
    packing_list: "on",
    certificate_of_origin: false,
    kyc_verified: 1,
  })
  assert.equal(partial.commercial_invoice, true)
  assert.equal(partial.packing_list, true)
  assert.equal(partial.certificate_of_origin, false)
  assert.equal(partial.kyc_verified, true)
  assert.equal(exportChecklistComplete(partial), false)

  const complete = normalizeExportChecklist({
    commercial_invoice: "true",
    packing_list: true,
    certificate_of_origin: "1",
    kyc_verified: "on",
  })
  assert.equal(exportChecklistComplete(complete), true)
})

test("export status only advances step by step and gates docs/exceptions", () => {
  const checklist = {
    commercial_invoice: true,
    packing_list: true,
    certificate_of_origin: true,
    kyc_verified: true,
  }
  const incomplete = { ...checklist, kyc_verified: false }

  assert.equal(nextExportStatus("awaiting", "delivered", { checklist }).ok, false)
  assert.equal(
    nextExportStatus("awaiting", "docs_approved", { checklist: incomplete }).ok,
    false
  )
  const approved = nextExportStatus("awaiting", "docs_approved", { checklist })
  assert.equal(approved.ok, true)
  if (approved.ok) {
    assert.equal(approved.status, "docs_approved")
    assert.equal(approved.stamps.approved, true)
  }

  assert.equal(
    nextExportStatus("docs_approved", "dispatched", { checklist, openExceptions: 1 }).ok,
    false
  )
  assert.equal(
    nextExportStatus("docs_approved", "dispatched", { checklist, openExceptions: 0 }).ok,
    true
  )
  assert.equal(
    nextExportStatus("dispatched", "delivered", { checklist, openExceptions: 2 }).ok,
    false
  )
  const delivered = nextExportStatus("dispatched", "delivered", {
    checklist,
    openExceptions: 0,
  })
  assert.equal(delivered.ok, true)
  if (delivered.ok) assert.equal(delivered.stamps.delivered, true)

  assert.equal(nextExportStatus("waiting", "docs_approved", { checklist }).ok, false)
  assert.equal(nextExportStatus("awaiting", "awaiting", { checklist }).ok, false)
})

test("exception input, resolution and customs status validate and trim", () => {
  assert.deepEqual(parseExceptionInput({ kind: "DELAYED", note: "  Customs queue  " }, ["s1"]), {
    ok: true,
    value: { kind: "delayed", note: "Customs queue", shipment_id: null },
  })
  assert.equal(
    parseExceptionInput({ kind: "damaged", note: "Crushed", shipment_id: "s1" }, ["s1"]).ok,
    true
  )
  assert.equal(
    parseExceptionInput({ kind: "damaged", note: "Crushed", shipment_id: "s2" }, ["s1"]).ok,
    false
  )
  assert.equal(parseExceptionInput({ kind: "weather", note: "Storm" }).ok, false)
  assert.equal(parseExceptionInput({ kind: "lost", note: "   " }).ok, false)

  assert.deepEqual(parseExceptionResolution("  Replacement dispatched  "), {
    ok: true,
    resolution: "Replacement dispatched",
  })
  assert.equal(parseExceptionResolution("").ok, false)

  assert.deepEqual(parseCustomsStatus("CLEARED"), { ok: true, value: "cleared" })
  assert.equal(parseCustomsStatus("unknown").ok, false)
})
