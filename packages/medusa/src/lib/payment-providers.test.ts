import assert from "node:assert/strict"
import test from "node:test"
import { createHmac } from "node:crypto"
import {
  getPaymentProvider,
  listPaymentProviders,
  normalizeWebhookEvent,
  ProviderNotConfiguredError,
  resolveChargeCurrency,
  verifyRazorpaySignature,
  verifyStripeSignature,
} from "./payment-providers.ts"

test("manual and cod drivers are configured; stripe/razorpay stubs are not", () => {
  const listed = listPaymentProviders()
  assert.deepEqual(listed.find((p) => p.name === "manual"), { name: "manual", configured: true })
  assert.deepEqual(listed.find((p) => p.name === "cod"), { name: "cod", configured: true })
  assert.deepEqual(listed.find((p) => p.name === "stripe"), { name: "stripe", configured: false })
  assert.deepEqual(listed.find((p) => p.name === "razorpay"), { name: "razorpay", configured: false })
  assert.throws(() => getPaymentProvider("paypal"), /Unknown payment provider/)
})

test("manual driver captures immediately; cod stays pending", async () => {
  const manual = getPaymentProvider("manual")
  const intent = await manual.createIntent({ order_id: "o1", amount: 259900, currency_code: "inr", provider: "manual" })
  assert.equal(intent.status, "captured")
  assert.match(intent.provider_reference, /^pay_manual_/)

  const cod = getPaymentProvider("cod")
  const codIntent = await cod.createIntent({ order_id: "o2", amount: 1000, currency_code: "inr", provider: "cod" })
  assert.equal(codIntent.status, "pending")
  const refund = await cod.refund({ provider: "cod", provider_reference: codIntent.provider_reference, amount: 1000, currency_code: "inr" })
  assert.equal(refund.status, "processed")
})

test("unconfigured stubs refuse with a clear credentials error", async () => {
  for (const name of ["stripe", "razorpay"] as const) {
    const driver = getPaymentProvider(name)
    await assert.rejects(
      () => driver.createIntent({ order_id: "o1", amount: 1, currency_code: "inr", provider: name }),
      ProviderNotConfiguredError
    )
    await assert.rejects(
      () => driver.refund({ provider: name, provider_reference: "x", amount: 1, currency_code: "inr" }),
      ProviderNotConfiguredError
    )
  }
})

test("charge currency decision charges INR and keeps the display currency", () => {
  const result = resolveChargeCurrency("usd", "stripe")
  assert.equal(result.charge_currency, "inr")
  assert.equal(result.display_currency, "usd")
  assert.equal(result.charged_in_display, false)
  assert.equal(resolveChargeCurrency(null, "manual").display_currency, null)
})

test("stripe signature verification accepts valid and rejects tampered", () => {
  const secret = "whsec_test"
  const body = JSON.stringify({ id: "evt_1", type: "payment_intent.succeeded" })
  const timestamp = "1700000000"
  const sig = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")
  const header = `t=${timestamp},v1=${sig}`
  assert.equal(verifyStripeSignature(body, header, secret), true)
  assert.equal(verifyStripeSignature(body + " ", header, secret), false, "tampered body fails")
  assert.equal(verifyStripeSignature(body, header, "whsec_wrong"), false, "wrong secret fails")
  assert.equal(verifyStripeSignature(body, null, secret), false, "missing header fails")
  assert.equal(verifyStripeSignature(body, `t=${timestamp}`, secret), false, "missing v1 fails")
})

test("razorpay signature verification accepts valid and rejects tampered", () => {
  const secret = "rl_test"
  const body = JSON.stringify({ event: "payment.captured" })
  const sig = createHmac("sha256", secret).update(body).digest("hex")
  assert.equal(verifyRazorpaySignature(body, sig, secret), true)
  assert.equal(verifyRazorpaySignature(body, sig.slice(0, -1) + "0", secret), false)
  assert.equal(verifyRazorpaySignature(body, undefined, secret), false)
})

test("stripe events normalize to the shared shape", () => {
  const captured = normalizeWebhookEvent("stripe", {
    id: "evt_1",
    type: "payment_intent.succeeded",
    data: { object: { id: "pi_123", amount: 259900, currency: "inr" } },
  })
  assert.equal(captured.type, "payment.captured")
  assert.equal(captured.provider_reference, "pi_123")
  assert.equal(captured.amount, 259900)
  assert.equal(captured.currency_code, "inr")

  const failed = normalizeWebhookEvent("stripe", {
    id: "evt_2",
    type: "payment_intent.payment_failed",
    data: { object: { id: "pi_456", amount: 100, currency: "usd" } },
  })
  assert.equal(failed.type, "payment.failed")

  const ignored = normalizeWebhookEvent("stripe", { id: "evt_3", type: "customer.created" })
  assert.equal(ignored.type, "ignored")
})

test("razorpay events normalize to the shared shape", () => {
  const captured = normalizeWebhookEvent("razorpay", {
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_123", order_id: "order_1", amount: 50000, currency: "INR" } } },
  })
  assert.equal(captured.type, "payment.captured")
  assert.equal(captured.provider_reference, "pay_123")
  assert.equal(captured.amount, 50000)
  assert.equal(captured.currency_code, "inr")

  const refund = normalizeWebhookEvent("razorpay", {
    event: "refund.processed",
    payload: { refund: { entity: { id: "rfnd_1", amount: 1000 } } },
  })
  assert.equal(refund.type, "refund.processed")

  const ignored = normalizeWebhookEvent("razorpay", { event: "payment.authorized" })
  assert.equal(ignored.type, "ignored")
})
