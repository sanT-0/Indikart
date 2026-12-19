import assert from "node:assert/strict"
import test from "node:test"
import { createHmac } from "node:crypto"
import {
  getPaymentProvider,
  listPaymentProviders,
  mapRazorpayRefundStatus,
  mapStripeRefundStatus,
  normalizeWebhookEvent,
  ProviderNotConfiguredError,
  resolveChargeCurrency,
  verifyRazorpayPaymentSignature,
  verifyRazorpaySignature,
  verifyStripeSignature,
} from "./payment-providers.ts"

function withEnv(name: string, value: string | undefined, fn: () => void | Promise<void>) {
  const previous = process.env[name]
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
  const restore = () => {
    if (previous === undefined) delete process.env[name]
    else process.env[name] = previous
  }
  try {
    const result = fn()
    if (result instanceof Promise) return result.finally(restore)
    restore()
  } catch (err) {
    restore()
    throw err
  }
}

test("manual and cod drivers are configured; stripe reads env at call time", () => {
  withEnv("STRIPE_API_KEY", undefined, () => {
    let listed = listPaymentProviders()
    assert.deepEqual(listed.find((p) => p.name === "manual"), { name: "manual", configured: true })
    assert.deepEqual(listed.find((p) => p.name === "cod"), { name: "cod", configured: true })
    assert.deepEqual(listed.find((p) => p.name === "stripe"), { name: "stripe", configured: false })
    assert.deepEqual(listed.find((p) => p.name === "razorpay"), { name: "razorpay", configured: false })

    process.env.STRIPE_API_KEY = "sk_test_dummy"
    listed = listPaymentProviders()
    assert.deepEqual(listed.find((p) => p.name === "stripe"), { name: "stripe", configured: true })
    assert.throws(() => getPaymentProvider("paypal"), /Unknown payment provider/)
  })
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

test("stripe refuses with a clear credentials error without STRIPE_API_KEY", async () => {
  await withEnv("STRIPE_API_KEY", undefined, async () => {
    const driver = getPaymentProvider("stripe")
    assert.equal(driver.configured, false)
    await assert.rejects(
      () => driver.createIntent({ order_id: "o1", amount: 1, currency_code: "inr", provider: "stripe" }),
      ProviderNotConfiguredError
    )
    await assert.rejects(
      () => driver.refund({ provider: "stripe", provider_reference: "pi_x", amount: 1, currency_code: "inr" }),
      ProviderNotConfiguredError
    )
  })
})

test("razorpay driver needs both keys, calls the Orders/Refunds REST API and maps outcomes", async () => {
  await withEnv("RAZORPAY_KEY_ID", undefined, async () => {
    await withEnv("RAZORPAY_KEY_SECRET", undefined, async () => {
      const driver = getPaymentProvider("razorpay")
      assert.equal(driver.configured, false)
      await assert.rejects(
        () => driver.createIntent({ order_id: "o1", amount: 1, currency_code: "inr", provider: "razorpay" }),
        ProviderNotConfiguredError
      )
      await assert.rejects(
        () => driver.refund({ provider: "razorpay", provider_reference: "x", amount: 1, currency_code: "inr" }),
        ProviderNotConfiguredError
      )
    })
    await withEnv("RAZORPAY_KEY_SECRET", "rzp_secret", async () => {
      assert.equal(getPaymentProvider("razorpay").configured, false, "secret without key id is not configured")
    })
  })

  await withEnv("RAZORPAY_KEY_ID", "rzp_test_id", async () => {
    await withEnv("RAZORPAY_KEY_SECRET", "rzp_secret", async () => {
      const driver = getPaymentProvider("razorpay")
      assert.equal(driver.configured, true)
      assert.deepEqual(
        listPaymentProviders().find((p) => p.name === "razorpay"),
        { name: "razorpay", configured: true }
      )
      const originalFetch = globalThis.fetch
      const calls: { url: string; method: string; auth: string; body: any }[] = []
      let failNext = false
      globalThis.fetch = (async (input: any, init: any = {}) => {
        calls.push({
          url: String(input),
          method: String(init.method ?? "GET"),
          auth: String(init.headers?.authorization ?? ""),
          body: init.body ? JSON.parse(String(init.body)) : null,
        })
        if (failNext) {
          return new Response(JSON.stringify({ error: { description: "Authentication failed" } }), {
            status: 401,
            headers: { "content-type": "application/json" },
          })
        }
        if (String(input).endsWith("/orders")) {
          return new Response(
            JSON.stringify({ id: "order_123", amount: 50000, currency: "INR", status: "created" }),
            { status: 200, headers: { "content-type": "application/json" } }
          )
        }
        return new Response(
          JSON.stringify({ id: "rfnd_1", payment_id: "pay_123", amount: 1000, status: "processed" }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      }) as typeof fetch
      try {
        const intent = await driver.createIntent({
          order_id: "o1",
          amount: 50000,
          currency_code: "inr",
          provider: "razorpay",
          metadata: { display_id: "42", empty: "" },
        })
        assert.equal(intent.provider, "razorpay")
        assert.equal(intent.provider_reference, "order_123")
        assert.equal(intent.status, "requires_payment")
        assert.equal(intent.client_secret, null)
        assert.equal(intent.raw?.razorpay_key_id, "rzp_test_id")
        assert.equal(calls[0].url, "https://api.razorpay.com/v1/orders")
        assert.equal(calls[0].method, "POST")
        assert.equal(
          calls[0].auth,
          `Basic ${Buffer.from("rzp_test_id:rzp_secret").toString("base64")}`
        )
        assert.equal(calls[0].body.amount, 50000)
        assert.equal(calls[0].body.currency, "INR")
        assert.equal(calls[0].body.receipt, "o1")
        assert.deepEqual(calls[0].body.notes, { order_id: "o1", display_id: "42" })

        const refund = await driver.refund({
          provider: "razorpay",
          provider_reference: "pay_123",
          payment_reference: "pr_1",
          amount: 1000,
          currency_code: "inr",
          reason: "customer request",
        })
        assert.equal(calls[1].url, "https://api.razorpay.com/v1/payments/pay_123/refund")
        assert.equal(calls[1].body.amount, 1000)
        assert.deepEqual(calls[1].body.notes, { payment_record: "pr_1", note: "customer request" })
        assert.equal(refund.provider_refund_ref, "rfnd_1")
        assert.equal(refund.status, "processed")

        failNext = true
        await assert.rejects(
          () =>
            driver.createIntent({
              order_id: "o1",
              amount: 100,
              currency_code: "inr",
              provider: "razorpay",
            }),
          (err: any) => {
            assert.match(String(err?.message), /Razorpay POST \/orders failed \(401\): Authentication failed/)
            assert.equal(String(err?.message).includes("rzp_secret"), false, "secret never appears in errors")
            return true
          }
        )
      } finally {
        globalThis.fetch = originalFetch
      }
    })
  })

  assert.equal(mapRazorpayRefundStatus("processed"), "processed")
  assert.equal(mapRazorpayRefundStatus("pending"), "pending")
  assert.equal(mapRazorpayRefundStatus("failed"), "failed")
  assert.equal(mapRazorpayRefundStatus(undefined), "pending")
})

test("stripe refund status maps to pending, processed or failed", () => {
  assert.equal(mapStripeRefundStatus("succeeded"), "processed")
  assert.equal(mapStripeRefundStatus("pending"), "pending")
  assert.equal(mapStripeRefundStatus("requires_action"), "pending")
  assert.equal(mapStripeRefundStatus("failed"), "failed")
  assert.equal(mapStripeRefundStatus("canceled"), "failed")
})

test("charge currency decision charges INR and keeps the display currency", () => {
  const result = resolveChargeCurrency("usd", "stripe")
  assert.equal(result.charge_currency, "inr")
  assert.equal(result.display_currency, "usd")
  assert.equal(result.charged_in_display, false)
  assert.equal(resolveChargeCurrency(null, "manual").display_currency, null)
})

test("stripe signature accepts any v1 during rotation and rejects stale timestamps", () => {
  const secret = "whsec_test"
  const body = JSON.stringify({ id: "evt_1", type: "payment_intent.succeeded" })
  const timestamp = String(Math.floor(Date.now() / 1000))
  const sig = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=${sig}`, secret), true)
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=deadbeef,v1=${sig}`, secret), true, "second v1 matches")
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=${sig},v1=deadbeef`, secret), true, "first v1 matches")
  assert.equal(verifyStripeSignature(body + " ", `t=${timestamp},v1=${sig}`, secret), false, "tampered body fails")
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=${sig}`, "whsec_wrong"), false, "wrong secret fails")
  assert.equal(verifyStripeSignature(body, null, secret), false, "missing header fails")
  assert.equal(verifyStripeSignature(body, `t=${timestamp}`, secret), false, "missing v1 fails")

  const stale = String(Math.floor(Date.now() / 1000) - 3600)
  const staleSig = createHmac("sha256", secret).update(`${stale}.${body}`).digest("hex")
  assert.equal(verifyStripeSignature(body, `t=${stale},v1=${staleSig}`, secret), false, "old timestamp rejected")
})

test("razorpay signature verification accepts valid and rejects tampered", () => {
  const secret = "rl_test"
  const body = JSON.stringify({ event: "payment.captured" })
  const sig = createHmac("sha256", secret).update(body).digest("hex")
  assert.equal(verifyRazorpaySignature(body, sig, secret), true)
  assert.equal(verifyRazorpaySignature(body, sig.slice(0, -1) + "0", secret), false)
  assert.equal(verifyRazorpaySignature(body, undefined, secret), false)

  const keySecret = "rzp_secret"
  const paymentSig = createHmac("sha256", keySecret).update("order_1|pay_1").digest("hex")
  assert.equal(verifyRazorpayPaymentSignature("order_1", "pay_1", paymentSig, keySecret), true)
  assert.equal(verifyRazorpayPaymentSignature("order_1", "pay_2", paymentSig, keySecret), false)
  assert.equal(verifyRazorpayPaymentSignature("order_1", "pay_1", paymentSig, "wrong"), false)
  assert.equal(verifyRazorpayPaymentSignature("order_1", "pay_1", undefined, keySecret), false)
})

test("stripe events normalize to the shared shape including refund states", () => {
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

  const refund = normalizeWebhookEvent("stripe", {
    id: "evt_4",
    type: "charge.refund.updated",
    data: {
      object: {
        id: "re_1",
        object: "refund",
        status: "succeeded",
        payment_intent: "pi_123",
        amount: 500,
        currency: "inr",
      },
    },
  })
  assert.equal(refund.type, "refund.processed")
  assert.equal(refund.provider_reference, "re_1")
  assert.equal(refund.payment_reference, "pi_123")
  assert.equal(refund.amount, 500)

  const pending = normalizeWebhookEvent("stripe", {
    id: "evt_5",
    type: "charge.refund.updated",
    data: { object: { id: "re_2", status: "pending", payment_intent: "pi_123", amount: 500 } },
  })
  assert.equal(pending.type, "refund.pending")

  const failedRefund = normalizeWebhookEvent("stripe", {
    id: "evt_6",
    type: "refund.failed",
    data: { object: { id: "re_3", status: "failed", payment_intent: "pi_123", amount: 500 } },
  })
  assert.equal(failedRefund.type, "refund.failed")
})

test("razorpay events normalize and honour the x-razorpay-event-id header", () => {
  const captured = normalizeWebhookEvent("razorpay", {
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_123", order_id: "order_1", amount: 50000, currency: "INR" } } },
  })
  assert.equal(captured.type, "payment.captured")
  assert.equal(captured.provider_reference, "pay_123")
  assert.equal(captured.payment_reference, "order_1")
  assert.equal(captured.amount, 50000)
  assert.equal(captured.currency_code, "inr")

  const withHeader = normalizeWebhookEvent(
    "razorpay",
    { event: "payment.captured", payload: { payment: { entity: { id: "pay_123", amount: 50000 } } } },
    { event_id: "evt_header_1" }
  )
  assert.equal(withHeader.event_id, "evt_header_1")
  const secondDelivery = normalizeWebhookEvent(
    "razorpay",
    { event: "payment.captured", payload: { payment: { entity: { id: "pay_123", amount: 50000 } } } },
    { event_id: "evt_header_2" }
  )
  assert.notEqual(withHeader.event_id, secondDelivery.event_id)

  const refund = normalizeWebhookEvent("razorpay", {
    event: "refund.processed",
    payload: { refund: { entity: { id: "rfnd_1", payment_id: "pay_123", amount: 1000 } } },
  })
  assert.equal(refund.type, "refund.processed")
  assert.equal(refund.payment_reference, "pay_123")

  const ignored = normalizeWebhookEvent("razorpay", { event: "payment.authorized" })
  assert.equal(ignored.type, "ignored")
})
