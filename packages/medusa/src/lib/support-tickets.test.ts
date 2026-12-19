import assert from "node:assert/strict"
import test from "node:test"
import {
  formatTicketNumber,
  parseReplyInput,
  parseTicketInput,
  parseTicketSequence,
  parseTicketStatus,
} from "./support-tickets.ts"

test("ticket numbers format and parse per year", () => {
  assert.equal(formatTicketNumber(1, 2026), "TCK-2026-0001")
  assert.equal(formatTicketNumber(42, 2027), "TCK-2027-0042")
  const numbers = ["TCK-2026-0001", "TCK-2026-0007", "TCK-2025-0099", "junk"]
  assert.equal(parseTicketSequence(numbers, 2026), 8)
  assert.equal(parseTicketSequence([], 2026), 1)
})

test("ticket input validates subject and body", () => {
  const ok = parseTicketInput({ subject: "  Wrong tracking number  ", body: " Order 5 shows delivered but nothing arrived. ", order_id: " order_1 " })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.input.subject, "Wrong tracking number")
    assert.equal(ok.input.body, "Order 5 shows delivered but nothing arrived.")
    assert.equal(ok.input.order_id, "order_1")
  }
  assert.match((parseTicketInput({ subject: "ab", body: "long enough body" }) as any).error, /Subject/)
  assert.match((parseTicketInput({ subject: "valid subject", body: "hi" }) as any).error, /describe/)
  const noOrder = parseTicketInput({ subject: "valid subject", body: "long enough body" })
  assert.equal(noOrder.ok, true)
  if (noOrder.ok) assert.equal(noOrder.input.order_id, null)
})

test("reply input rejects empty bodies", () => {
  assert.equal(parseReplyInput({ body: "  " }).ok, false)
  assert.equal(parseReplyInput({ body: "We are on it." }).ok, true)
})

test("ticket status accepts only the three states", () => {
  assert.deepEqual(parseTicketStatus(" OPEN "), { ok: true, status: "open" })
  assert.equal(parseTicketStatus("deleted").ok, false)
})
