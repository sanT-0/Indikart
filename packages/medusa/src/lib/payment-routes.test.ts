import assert from "node:assert/strict"
import test from "node:test"
import { createHmac } from "node:crypto"
import { createRequire } from "node:module"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Route modules use extensionless workspace imports; ts-node resolves them for
// this test without changing the Medusa build.
const requireCjs = createRequire(`${process.cwd()}/src/lib/payment-routes.test.ts`)
requireCjs("ts-node").register({
  transpileOnly: true,
  compilerOptions: { module: "CommonJS", moduleResolution: "node", esModuleInterop: true },
})
const { POST: checkoutStripePOST } = requireCjs("../api/store/checkout/stripe/route.ts")
const { POST: checkoutRazorpayPOST } = requireCjs("../api/store/checkout/razorpay/route.ts")
const { POST: razorpayVerifyPOST } = requireCjs("../api/store/checkout/razorpay/verify/route.ts")
const { POST: paymentWebhookPOST } = requireCjs("../api/webhooks/payments/[provider]/route.ts")

function makeRes() {
  return {
    statusCode: 200,
    body: undefined as any,
    headersSent: false,
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(body: any) {
      this.body = body
      return this
    },
  }
}

async function withEnv(
  name: string,
  value: string,
  fn: () => Promise<void>
): Promise<void> {
  const previous = process.env[name]
  process.env[name] = value
  try {
    await fn()
  } finally {
    if (previous === undefined) delete process.env[name]
    else process.env[name] = previous
  }
}

function signedStripeRequest(scope: any, payload: Record<string, unknown>) {
  const raw = JSON.stringify(payload)
  const timestamp = String(Math.floor(Date.now() / 1000))
  const signature = createHmac("sha256", "whsec_test")
    .update(`${timestamp}.${raw}`)
    .digest("hex")
  return {
    params: { provider: "stripe" },
    headers: { "stripe-signature": `t=${timestamp},v1=${signature}` },
    rawBody: Buffer.from(raw),
    body: payload,
    scope,
  }
}

test("stripe checkout refuses to start when any provider already captured payment", async () => {
  await withEnv("STRIPE_API_KEY", "sk_test_dummy", async () => {
    let created = 0
    let updated = 0
    const res = makeRes()
    const scope = {
      resolve(key: string) {
        if (key === ContainerRegistrationKeys.QUERY || key === "query") {
          return {
            graph: async () => ({
              data: [
                {
                  id: "o1",
                  display_id: 1,
                  email: "buyer@example.com",
                  customer_id: null,
                  status: "pending",
                  currency_code: "inr",
                  total: 1000,
                },
              ],
            }),
          }
        }
        if (key === "order_extension") {
          return {
            listPaymentRecords: async () => [
              {
                id: "pr_manual",
                order_id: "o1",
                provider: "manual",
                provider_reference: "pay_manual_1",
                status: "captured",
                amount: 1000,
                currency_code: "inr",
              },
            ],
            createPaymentRecords: async () => {
              created++
            },
            updatePaymentRecords: async () => {
              updated++
            },
          }
        }
        if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
          return { transaction: async (fn: any) => fn({ raw: async () => {} }) }
        }
        if (key === ContainerRegistrationKeys.LOGGER || key === "logger") {
          return { error() {} }
        }
        throw new Error(`Unexpected service ${key}`)
      },
    }

    await checkoutStripePOST(
      {
        body: { order_id: "o1", email: "buyer@example.com" },
        scope,
        headers: {},
        auth_context: {},
      } as any,
      res as any
    )

    assert.equal(res.statusCode, 409)
    assert.match(String(res.body?.message), /already been completed/)
    assert.equal(created, 0)
    assert.equal(updated, 0, "existing captured provider record must not be touched")
  })
})

test("duplicate webhook delivery is claimed before side effects and acknowledged", async () => {
  await withEnv("STRIPE_WEBHOOK_SECRET", "whsec_test", async () => {
    let updatedPayments = 0
    const ext = {
      createPaymentWebhookEvents: async () => {
        throw new Error("duplicate key value violates unique constraint")
      },
      listPaymentWebhookEvents: async () => [
        { id: "pweb_1", provider: "stripe", event_id: "evt_dup", status: "processed" },
      ],
      updatePaymentRecords: async () => {
        updatedPayments++
      },
    }
    const scope = {
      resolve(key: string) {
        if (key === "order_extension") return ext
        if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
          return { raw: async () => ({ rows: [] }) }
        }
        throw new Error(`Unexpected service ${key}`)
      },
    }
    const payload = {
      id: "evt_dup",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_1", amount: 1000, currency: "inr" } },
    }
    const res = makeRes()
    await paymentWebhookPOST(signedStripeRequest(scope, payload) as any, res as any)
    assert.equal(res.statusCode, 200)
    assert.equal(res.body?.duplicate, true)
    assert.equal(updatedPayments, 0)
  })
})

test("webhook processing failure marks the claimed event failed for provider retry", async () => {
  await withEnv("STRIPE_WEBHOOK_SECRET", "whsec_test", async () => {
    const rawCalls: any[] = []
    const ext = {
      createPaymentWebhookEvents: async () => ({ id: "pweb_fail" }),
      updatePaymentWebhookEvents: async () => {},
      listPaymentRecords: async () => {
        throw new Error("database unavailable")
      },
    }
    const scope = {
      resolve(key: string) {
        if (key === "order_extension") return ext
        if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
          return {
            raw: async (sql: string, params: any[]) => {
              rawCalls.push({ sql, params })
              return { rows: [] }
            },
          }
        }
        if (key === ContainerRegistrationKeys.LOGGER || key === "logger") return { error() {} }
        throw new Error(`Unexpected service ${key}`)
      },
    }
    const payload = {
      id: "evt_fail",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_fail", amount: 1000, currency: "inr" } },
    }
    const res = makeRes()
    await paymentWebhookPOST(signedStripeRequest(scope, payload) as any, res as any)
    assert.equal(res.statusCode, 500)
    assert.equal(rawCalls.length, 1)
    assert.match(rawCalls[0].sql, /set status = 'failed'/)
    assert.equal(rawCalls[0].params[1], "pweb_fail")
  })
})

function signedRazorpayRequest(scope: any, payload: Record<string, unknown>, eventId = "evt_rzp_1") {
  const raw = JSON.stringify(payload)
  const signature = createHmac("sha256", "rl_test").update(raw).digest("hex")
  return {
    params: { provider: "razorpay" },
    headers: { "x-razorpay-signature": signature, "x-razorpay-event-id": eventId },
    rawBody: Buffer.from(raw),
    body: payload,
    scope,
  }
}

test("razorpay checkout refuses without keys and creates a Razorpay order record", async () => {
  await withEnv("RAZORPAY_KEY_ID", "", async () => {
    await withEnv("RAZORPAY_KEY_SECRET", "", async () => {
      const res = makeRes()
      await checkoutRazorpayPOST(
        { body: { order_id: "o1", email: "buyer@example.com" }, scope: {}, headers: {}, auth_context: {} } as any,
        res as any
      )
      assert.equal(res.statusCode, 400)
      assert.match(String(res.body?.message), /not configured/)
    })
  })

  await withEnv("RAZORPAY_KEY_ID", "rzp_test_id", async () => {
    await withEnv("RAZORPAY_KEY_SECRET", "rzp_secret", async () => {
      const originalFetch = globalThis.fetch
      let orderedBody: any = null
      globalThis.fetch = (async (input: any, init: any = {}) => {
        assert.equal(String(input), "https://api.razorpay.com/v1/orders")
        orderedBody = JSON.parse(String(init.body))
        return new Response(JSON.stringify({ id: "order_abc", amount: 1000, currency: "INR", status: "created" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      }) as typeof fetch
      const records: any[] = []
      const scope = {
        resolve(key: string) {
          if (key === ContainerRegistrationKeys.QUERY || key === "query") {
            return {
              graph: async () => ({
                data: [
                  {
                    id: "o1",
                    display_id: 9,
                    email: "buyer@example.com",
                    customer_id: null,
                    status: "pending",
                    currency_code: "inr",
                    total: 1000,
                  },
                ],
              }),
            }
          }
          if (key === "order_extension") {
            return {
              listPaymentRecords: async (filter: any) =>
                records.filter((row) => {
                  if (filter?.order_id) return row.order_id === filter.order_id
                  if (filter?.provider_reference) return row.provider_reference === filter.provider_reference
                  return true
                }),
              createPaymentRecords: async (data: any) => {
                const row = { id: "pr_rzp", ...data }
                records.push(row)
                return row
              },
              deletePaymentRecords: async () => {},
              updatePaymentRecords: async () => {},
            }
          }
          if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
            return { transaction: async (fn: any) => fn({ raw: async () => {} }) }
          }
          if (key === ContainerRegistrationKeys.LOGGER || key === "logger") return { error() {} }
          throw new Error(`Unexpected service ${key}`)
        },
      }
      try {
        const res = makeRes()
        await checkoutRazorpayPOST(
          {
            body: { order_id: "o1", email: "buyer@example.com" },
            scope,
            headers: {},
            auth_context: {},
          } as any,
          res as any
        )
        assert.equal(res.statusCode, 201)
        assert.equal(res.body.razorpay_order_id, "order_abc")
        assert.equal(res.body.razorpay_key_id, "rzp_test_id")
        assert.equal(res.body.status, "requires_payment")
        assert.equal(orderedBody.amount, 1000)
        assert.equal(orderedBody.currency, "INR")
        assert.equal(orderedBody.notes.order_id, "o1")
        assert.equal("payment_record_id" in orderedBody.notes, false)
        assert.equal(records.length, 1)
        assert.equal(records[0].provider, "razorpay")
        assert.equal(records[0].provider_reference, "order_abc")
        assert.equal(records[0].raw_payload.source, "checkout_razorpay")
        assert.equal(records[0].raw_payload.razorpay_key_id, "rzp_test_id")
      } finally {
        globalThis.fetch = originalFetch
      }
    })
  })
})

test("razorpay verify checks the handler signature and settles the order once", async () => {
  await withEnv("RAZORPAY_KEY_SECRET", "rzp_secret", async () => {
    const bad = makeRes()
    await razorpayVerifyPOST(
      {
        body: {
          razorpay_order_id: "order_1",
          razorpay_payment_id: "pay_1",
          razorpay_signature: "deadbeef",
        },
        scope: {},
      } as any,
      bad as any
    )
    assert.equal(bad.statusCode, 400)
    assert.match(String(bad.body?.message), /Invalid Razorpay payment signature/)

    const signature = createHmac("sha256", "rzp_secret").update("order_1|pay_1").digest("hex")
    const records: any[] = [
      {
        id: "pr_rzp",
        order_id: "o1",
        provider: "razorpay",
        provider_reference: "order_1",
        status: "requires_payment",
        raw_payload: { razorpay_key_id: "rzp_test_id" },
      },
    ]
    const statuses: any[] = []
    const outboxes: any[] = []
    const updates: any[] = []
    const ext = {
      listPaymentRecords: async (filter: any) =>
        records.filter((row) => row.provider_reference === filter?.provider_reference),
      updatePaymentRecords: async (data: any) => {
        updates.push(data)
        const row = records.find((record) => record.id === data.id)
        if (row) Object.assign(row, data)
        return row
      },
      createOrderStatusHistories: async (entry: any) => {
        statuses.push(entry)
      },
      listNotificationOutboxes: async (filter: any) =>
        outboxes.filter(
          (row) =>
            (!filter?.template || row.template === filter.template) &&
            (!filter?.entity_type || row.entity_type === filter.entity_type) &&
            (filter?.entity_id === undefined || row.entity_id === filter.entity_id) &&
            (!filter?.recipient_email || row.recipient_email === filter.recipient_email)
        ),
      createNotificationOutboxes: async (row: any) => {
        outboxes.push(row)
        return row
      },
      listOrderBusinessModels: async () => [{ id: "bm_1", order_id: "o1", model: "merchant_exporter" }],
    }
    const scope = {
      resolve(key: string) {
        if (key === "order_extension") return ext
        if (key === "rfq") return ext
        if (key === ContainerRegistrationKeys.QUERY || key === "query") {
          return {
            graph: async () => ({
              data: [
                {
                  id: "o1",
                  display_id: 7,
                  email: "buyer@example.com",
                  currency_code: "inr",
                  total: 50000,
                },
              ],
            }),
          }
        }
        if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
          return { transaction: async (fn: any) => fn({ raw: async () => {} }) }
        }
        if (key === ContainerRegistrationKeys.LOGGER || key === "logger") return { error() {} }
        throw new Error(`Unexpected service ${key}`)
      },
    }
    const request = {
      body: {
        razorpay_order_id: "order_1",
        razorpay_payment_id: "pay_1",
        razorpay_signature: signature,
      },
      scope,
    }
    const first = makeRes()
    await razorpayVerifyPOST(request as any, first as any)
    assert.equal(first.statusCode, 200)
    assert.equal(first.body.ok, true)
    assert.equal(first.body.order_id, "o1")
    assert.equal(records[0].status, "captured")
    assert.equal(records[0].provider_reference, "pay_1")
    assert.equal(records[0].raw_payload.razorpay_signature_verified, true)
    assert.equal(updates.length, 1)
    assert.equal(statuses.length, 1)
    assert.equal(statuses[0].status, "payment_captured")
    assert.deepEqual(
      outboxes.map((row) => row.template).sort(),
      ["order.confirmed", "payment.confirmed"]
    )

    const second = makeRes()
    await razorpayVerifyPOST(request as any, second as any)
    assert.equal(second.statusCode, 200)
    assert.equal(updates.length, 1, "duplicate verify is a no-op")
    assert.equal(statuses.length, 1)
    assert.equal(outboxes.length, 2, "notifications are not queued twice")
  })
})

test("razorpay payment.captured webhook matches the order id record and stores the payment id", async () => {
  await withEnv("RAZORPAY_WEBHOOK_SECRET", "rl_test", async () => {
    const records: any[] = [
      {
        id: "pr_rzp",
        order_id: "o1",
        provider: "razorpay",
        provider_reference: "order_1",
        status: "requires_payment",
        amount: 50000,
        raw_payload: { source: "checkout_razorpay", razorpay_key_id: "rzp_test_id" },
      },
    ]
    const updates: any[] = []
    const statuses: any[] = []
    const outboxes: any[] = []
    const ext = {
      createPaymentWebhookEvents: async () => ({ id: "pweb_rzp" }),
      updatePaymentWebhookEvents: async () => {},
      listPaymentRecords: async (filter: any) =>
        records.filter(
          (row) =>
            (!filter?.provider || row.provider === filter.provider) &&
            (!filter?.provider_reference || row.provider_reference === filter.provider_reference)
        ),
      updatePaymentRecords: async (data: any) => {
        updates.push(data)
        const row = records.find((record) => record.id === data.id)
        if (row) Object.assign(row, data)
        return row
      },
      createOrderStatusHistories: async (entry: any) => {
        statuses.push(entry)
      },
      listNotificationOutboxes: async (filter: any) =>
        outboxes.filter(
          (row) =>
            (!filter?.template || row.template === filter.template) &&
            (!filter?.entity_type || row.entity_type === filter.entity_type) &&
            (filter?.entity_id === undefined || row.entity_id === filter.entity_id) &&
            (!filter?.recipient_email || row.recipient_email === filter.recipient_email)
        ),
      createNotificationOutboxes: async (row: any) => {
        outboxes.push(row)
        return row
      },
      listOrderBusinessModels: async () => [{ id: "bm_1", order_id: "o1", model: "merchant_exporter" }],
    }
    const scope = {
      resolve(key: string) {
        if (key === "order_extension") return ext
        if (key === "rfq") return ext
        if (key === ContainerRegistrationKeys.QUERY || key === "query") {
          return {
            graph: async () => ({
              data: [
                {
                  id: "o1",
                  display_id: 7,
                  email: "buyer@example.com",
                  currency_code: "inr",
                  total: 50000,
                },
              ],
            }),
          }
        }
        if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
          return { raw: async () => ({ rows: [] }) }
        }
        if (key === ContainerRegistrationKeys.LOGGER || key === "logger") return { error() {} }
        throw new Error(`Unexpected service ${key}`)
      },
    }
    const payload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: { id: "pay_1", order_id: "order_1", amount: 50000, currency: "INR" },
        },
      },
    }
    const res = makeRes()
    await paymentWebhookPOST(signedRazorpayRequest(scope, payload) as any, res as any)
    assert.equal(res.statusCode, 200)
    assert.equal(res.body.matched, true)
    assert.equal(records[0].status, "captured")
    assert.equal(records[0].provider_reference, "pay_1")
    assert.equal(updates[0].provider_reference, "pay_1")
    assert.equal(statuses[0].status, "payment_captured")
  })
})

func_refund_tests()

function func_refund_tests() {
  function refundScope(input: {
    recordStatus?: string
    refunds: any[]
  }) {
    const paymentUpdates: any[] = []
    const refundUpdates: any[] = []
    const records = [
      {
        id: "pr1",
        order_id: "o1",
        provider: "stripe",
        provider_reference: "pi_1",
        amount: 1000,
        currency_code: "inr",
        status: input.recordStatus ?? "captured",
      },
    ]
    const refunds = input.refunds
    const ext = {
      createPaymentWebhookEvents: async () => ({ id: "pweb_refund" }),
      updatePaymentWebhookEvents: async () => {},
      listPaymentRecords: async (filter: any) =>
        records.filter((row) => row.provider_reference === filter?.provider_reference),
      updatePaymentRecords: async (data: any) => {
        paymentUpdates.push(data)
        const row = records.find((record) => record.id === data.id)
        if (row) Object.assign(row, data)
        return row
      },
      listOrderRefunds: async (filter: any) =>
        refunds.filter((row) => {
          if (filter?.provider_refund_ref) {
            return row.provider_refund_ref === filter.provider_refund_ref
          }
          if (filter?.order_id) return row.order_id === filter.order_id
          return true
        }),
      updateOrderRefunds: async (data: any) => {
        refundUpdates.push(data)
        const row = refunds.find((refund) => refund.id === data.id)
        if (row) Object.assign(row, data)
        return row ?? data
      },
      createOrderStatusHistories: async () => {},
      listOrderRefundItems: async () => [],
      listOrderFinances: async () => [],
    }
    const scope = {
      resolve(key: string) {
        if (key === "order_extension") return ext
        if (key === "payout") {
          return {
            listPayoutLedgers: async () => [],
            updatePayoutLedgers: async () => {},
            createSettlementAdjustments: async () => ({ amount: 0 }),
          }
        }
        if (key === ContainerRegistrationKeys.QUERY || key === "query") {
          return {
            graph: async () => ({ data: [{ id: "o1", display_id: 1, email: null }] }),
          }
        }
        if (key === ContainerRegistrationKeys.PG_CONNECTION || key === "pg_connection") {
          return { raw: async () => ({ rows: [] }) }
        }
        if (key === ContainerRegistrationKeys.LOGGER || key === "logger") return { error() {} }
        throw new Error(`Unexpected service ${key}`)
      },
    }
    return { scope, paymentUpdates, refundUpdates, refunds }
  }

  test("refund webhook sums processed partial refunds before marking payment refunded", async () => {
    await withEnv("STRIPE_WEBHOOK_SECRET", "whsec_test", async () => {
      const refunds = [
        {
          id: "r_old",
          order_id: "o1",
          amount: 500,
          status: "processed",
          provider: "stripe",
          provider_refund_ref: "re_old",
          business_model: "marketplace",
        },
        {
          id: "r_new",
          order_id: "o1",
          amount: 500,
          status: "processing",
          provider: "stripe",
          provider_refund_ref: "re_new",
          business_model: "marketplace",
        },
      ]
      const { scope, paymentUpdates, refunds: rows } = refundScope({ refunds })
      const payload = {
        id: "evt_ref_1",
        type: "charge.refund.updated",
        data: {
          object: {
            id: "re_new",
            object: "refund",
            status: "succeeded",
            payment_intent: "pi_1",
            amount: 500,
            currency: "inr",
          },
        },
      }
      const res = makeRes()
      await paymentWebhookPOST(signedStripeRequest(scope, payload) as any, res as any)
      assert.equal(res.statusCode, 200)
      assert.equal(rows.find((row) => row.id === "r_new")?.status, "processed")
      assert.equal(paymentUpdates.length, 1)
      assert.equal(paymentUpdates[0].status, "refunded")
    })
  })

  test("failed refund webhook marks refund failed without marking payment refunded", async () => {
    await withEnv("STRIPE_WEBHOOK_SECRET", "whsec_test", async () => {
      const refunds = [
        {
          id: "r_fail",
          order_id: "o1",
          amount: 300,
          status: "processing",
          provider: "stripe",
          provider_refund_ref: "re_fail",
          business_model: "marketplace",
        },
      ]
      const { scope, paymentUpdates, refunds: rows } = refundScope({ refunds })
      const payload = {
        id: "evt_ref_2",
        type: "refund.failed",
        data: {
          object: {
            id: "re_fail",
            object: "refund",
            status: "failed",
            payment_intent: "pi_1",
            amount: 300,
            currency: "inr",
          },
        },
      }
      const res = makeRes()
      await paymentWebhookPOST(signedStripeRequest(scope, payload) as any, res as any)
      assert.equal(res.statusCode, 200)
      assert.equal(rows.find((row) => row.id === "r_fail")?.status, "failed")
      assert.equal(paymentUpdates.length, 0)
    })
  })
}
