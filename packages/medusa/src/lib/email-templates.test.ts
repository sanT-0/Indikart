import assert from "node:assert/strict"
import test from "node:test"
import { renderTemplate } from "./email-templates.ts"

test("known template renders title, payload rows and queued subject", () => {
  const rendered = renderTemplate(
    "order.dispatched",
    "Order #7 shipped",
    { order_id: "order_1", display_id: 7, carrier: "Delhivery", tracking_number: "TRK123" }
  )
  assert.equal(rendered.subject, "Order #7 shipped")
  assert.match(rendered.html, /Your order has shipped/)
  assert.match(rendered.html, /Delhivery/)
  assert.match(rendered.html, /TRK123/)
  assert.match(rendered.text, /Carrier: Delhivery/)
})

test("HTML payload values are escaped", () => {
  const rendered = renderTemplate("order.confirmed", null, { note: '<script>alert("x")</script>' })
  assert.doesNotMatch(rendered.html, /<script>/)
  assert.match(rendered.html, /&lt;script&gt;/)
})

test("missing queued subject falls back to template-derived subject", () => {
  const known = renderTemplate("buyer.registered", "", { customer_id: "cus_1" })
  assert.match(known.subject, /Welcome to Indikartz/)
  const unknown = renderTemplate("some.custom_event", null, { order_id: "o1" })
  assert.match(unknown.subject, /Indikartz|Some custom event/)
})

test("vendor action templates get a readable fallback subject", () => {
  const accepted = renderTemplate("order.vendor_accepted", null, { order_id: "o1" })
  assert.match(accepted.subject, /was accepted/)
  const rejected = renderTemplate("order.vendor_rejected", null, { order_id: "o1" })
  assert.match(rejected.subject, /was rejected/)
})

test("unknown template still renders a sendable generic email", () => {
  const rendered = renderTemplate("mystery.event", "Keep this subject", { amount: 500 })
  assert.equal(rendered.subject, "Keep this subject")
  assert.match(rendered.html, /Indikartz/)
  assert.match(rendered.text, /Amount: 500/)
})

test("null payload renders an empty but valid body", () => {
  const rendered = renderTemplate("order.cancelled", "Cancelled", null)
  assert.match(rendered.html, /order_cancelled|Order cancelled|Cancelled/i)
  assert.ok(rendered.text.length > 0)
})
