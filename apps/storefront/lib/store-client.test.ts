import test from 'node:test'
import assert from 'node:assert/strict'

test('checkout keeps the prepared cart snapshot and records the payment method', async () => {
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL = 'http://medusa.test'
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY = 'pk_test'
  const { checkout } = await import('./store-client.ts')
  const originalFetch = globalThis.fetch
  const calls: { url: string; method: string; body: any }[] = []
  const cart = {
    id: 'cart_1',
    currency_code: 'inr',
    email: null,
    items: [],
    item_total: 0,
    shipping_total: 0,
    tax_total: 0,
    total: 0,
    metadata: { indikartz_checkout: { country_code: 'US' }, payment_method: 'manual' },
  }
  globalThis.fetch = (async (input: any, init: any = {}) => {
    const url = String(input)
    const method = String(init.method ?? 'GET').toUpperCase()
    const body = init.body ? JSON.parse(String(init.body)) : null
    calls.push({ url, method, body })
    let payload: any = {}
    if (url.endsWith('/store/carts/cart_1') && method === 'GET') payload = { cart }
    else if (url.endsWith('/store/carts/cart_1') && method === 'POST') payload = { cart }
    else if (url.includes('/store/shipping-options')) payload = { shipping_options: [{ id: 'so_1' }] }
    else if (url.endsWith('/store/payment-collections')) payload = { payment_collection: { id: 'pc_1' } }
    else if (url.endsWith('/store/carts/cart_1/complete')) {
      payload = {
        type: 'order',
        order: { id: 'o_1', display_id: 1, email: 'buyer@example.com', total: 100, currency_code: 'inr' },
      }
    }
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as typeof fetch
  try {
    const order = await checkout('cart_1', {
      email: 'buyer@example.com',
      first_name: 'A',
      last_name: 'B',
      address_1: '1 Main St',
      city: 'Mumbai',
      province: 'MH',
      postal_code: '400001',
      country_code: 'IN',
      payment_method: 'stripe',
    })
    assert.equal(order.id, 'o_1')
    const update = calls.find((call) => call.method === 'POST' && call.url.endsWith('/store/carts/cart_1'))
    assert.deepEqual(update?.body.metadata, {
      indikartz_checkout: { country_code: 'US' },
      payment_method: 'stripe',
    })
    calls.length = 0
    await checkout('cart_1', {
      email: 'buyer@example.com',
      first_name: 'A',
      last_name: 'B',
      address_1: '1 Main St',
      city: 'Mumbai',
      province: 'MH',
      postal_code: '400001',
      country_code: 'IN',
      payment_method: 'razorpay',
    })
    const razorpayUpdate = calls.find(
      (call) => call.method === 'POST' && call.url.endsWith('/store/carts/cart_1')
    )
    assert.deepEqual(razorpayUpdate?.body.metadata, {
      indikartz_checkout: { country_code: 'US' },
      payment_method: 'razorpay',
    })
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('razorpay payment helpers post to the storefront checkout proxies', async () => {
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL = 'http://medusa.test'
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY = 'pk_test'
  const { createRazorpayPayment, verifyRazorpayPayment } = await import('./store-client.ts')
  const originalFetch = globalThis.fetch
  const calls: { url: string; body: any }[] = []
  globalThis.fetch = (async (input: any, init: any = {}) => {
    calls.push({ url: String(input), body: JSON.parse(String(init.body)) })
    const payload = String(input).includes('/verify')
      ? { ok: true, status: 'captured', order_id: 'o_1' }
      : {
          razorpay_order_id: 'order_1',
          razorpay_key_id: 'rzp_test_id',
          amount: 1000,
          currency_code: 'inr',
          status: 'requires_payment',
        }
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as typeof fetch
  try {
    const started = await createRazorpayPayment({ order_id: 'o_1', email: 'buyer@example.com' })
    assert.equal(started.ok, true)
    assert.equal(started.body.razorpay_order_id, 'order_1')
    const verified = await verifyRazorpayPayment({
      razorpay_order_id: 'order_1',
      razorpay_payment_id: 'pay_1',
      razorpay_signature: 'sig',
    })
    assert.equal(verified.body.ok, true)
    assert.deepEqual(
      calls.map((call) => call.url),
      ['/api/checkout/razorpay', '/api/checkout/razorpay/verify']
    )
    assert.deepEqual(calls[1].body, {
      razorpay_order_id: 'order_1',
      razorpay_payment_id: 'pay_1',
      razorpay_signature: 'sig',
    })
  } finally {
    globalThis.fetch = originalFetch
  }
})
