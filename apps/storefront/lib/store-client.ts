const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL?.replace(/\/$/, '')
const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY

/** True when the storefront can talk to the Medusa Store API. */
export const storeReady = Boolean(base && key)

export type StoreLineItem = {
  id: string
  product_id?: string
  variant_id?: string | null
  product_handle: string
  product_title: string
  variant_title: string | null
  thumbnail: string | null
  unit_price: number
  quantity: number
  total: number
}

export type StoreCart = {
  id: string
  currency_code: string
  email: string | null
  items: StoreLineItem[]
  item_total: number
  shipping_total: number
  tax_total: number
  total: number
  metadata?: Record<string, unknown> | null
  shipping_methods?: { id: string }[]
}

export type StoreOrder = {
  id: string
  display_id: number
  email: string
  total: number
  currency_code: string
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!base || !key) throw new Error('The store is not connected to a backend yet.')

  const res = await fetch(`${base}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-publishable-api-key': key,
      ...(init.headers ?? {}),
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.message || `Store request failed (${res.status})`)
  return body as T
}

export async function createCart(): Promise<StoreCart> {
  const { regions } = await call<{ regions: { id: string; currency_code: string }[] }>('/store/regions')
  const region = regions.find((r) => r.currency_code === 'inr') ?? regions[0]
  if (!region) throw new Error('No store region is configured.')
  const { cart } = await call<{ cart: StoreCart }>('/store/carts', {
    method: 'POST',
    body: JSON.stringify({ region_id: region.id }),
  })
  return cart
}

export async function getCart(id: string): Promise<StoreCart> {
  const { cart } = await call<{ cart: StoreCart }>(`/store/carts/${id}`)
  return cart
}

export async function addLineItem(
  cartId: string,
  variantId: string,
  quantity = 1
): Promise<StoreCart> {
  const { cart } = await call<{ cart: StoreCart }>(`/store/carts/${cartId}/line-items`, {
    method: 'POST',
    body: JSON.stringify({ variant_id: variantId, quantity }),
  })
  return cart
}

export async function updateLineItem(
  cartId: string,
  lineId: string,
  quantity: number
): Promise<StoreCart> {
  const { cart } = await call<{ cart: StoreCart }>(`/store/carts/${cartId}/line-items/${lineId}`, {
    method: 'POST',
    body: JSON.stringify({ quantity }),
  })
  return cart
}

export async function removeLineItem(cartId: string, lineId: string): Promise<StoreCart> {
  const { cart } = await call<{ cart: StoreCart }>(`/store/carts/${cartId}/line-items/${lineId}`, {
    method: 'DELETE',
  })
  return cart
}

export type CheckoutInput = {
  email: string
  first_name: string
  last_name: string
  address_1: string
  city: string
  province: string
  postal_code: string
  country_code?: string
  payment_method?: 'stripe' | 'razorpay' | 'manual'
}

export type EstimateMoney = {
  product_total: number
  shipping_total: number
  handling_total: number
  tax_total: number
  duty_estimate: number
  grand_total: number
}

export type CheckoutEstimate = {
  ok: boolean
  blocked: boolean
  message: string | null
  issues: {
    product_id: string
    variant_id: string | null
    title: string
    action: 'checkout' | 'rfq' | 'blocked'
    code: string | null
    reason: string
  }[]
  destination: { code: string; name: string; currency_code: string; duty_display_text: string | null } | null
  display_currency: { code: string; rate_to_inr: number; rate_source: string; rate_captured_at: string | null }
  charge_currency: 'INR'
  fx: { base: 'INR'; quote: string; rate_to_inr: number; rate_source: string; rate_captured_at: string | null }
  lines: {
    product_id: string
    variant_id: string | null
    handle: string | null
    title: string
    quantity: number
    unit_code: string
    unit_price: number
    retail_price: number
    price_source: 'tier' | 'wholesale' | 'retail'
    price_rule_id: string | null
    line_total: number
    display_unit_price: number
    display_line_total: number
    action: 'checkout' | 'rfq' | 'blocked'
    code: string | null
    reason: string | null
  }[]
  breakdown: { base: EstimateMoney; display: EstimateMoney }
  shipping: {
    method: 'manual'
    allowed: boolean
    blocked_reason: string | null
    min_days: number | null
    max_days: number | null
  }
}

async function storefrontPost(path: string, payload: unknown) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, body }
}

export function estimateCheckout(payload: {
  cart_id?: string
  items?: { product_id: string; variant_id?: string | null; quantity: number }[]
  country_code: string
  postal_code?: string
  currency?: string
}): Promise<{ ok: boolean; status: number; body: { estimate?: CheckoutEstimate; message?: string } }> {
  return storefrontPost('/api/checkout/estimate', payload)
}

export function prepareCheckout(payload: {
  cart_id: string
  country_code: string
  postal_code?: string
  currency?: string
}): Promise<{
  ok: boolean
  status: number
  body: { ok?: boolean; blocked?: boolean; message?: string; estimate?: CheckoutEstimate }
}> {
  return storefrontPost('/api/checkout/prepare', payload)
}

export type StripePaymentStart = {
  payment_record_id: string | null
  payment_intent_id: string
  client_secret: string
  amount: number
  currency_code: string
  status: 'requires_payment' | 'captured'
}

export type RazorpayPaymentStart = {
  payment_record_id: string | null
  razorpay_order_id: string
  razorpay_key_id: string
  amount: number
  currency_code: string
  status: 'requires_payment'
}

export function createRazorpayPayment(payload: {
  order_id: string
  email: string
}): Promise<{ ok: boolean; status: number; body: Partial<RazorpayPaymentStart> & { message?: string } }> {
  return storefrontPost('/api/checkout/razorpay', payload)
}

export function verifyRazorpayPayment(payload: {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}): Promise<{
  ok: boolean
  status: number
  body: { ok?: boolean; status?: string; payment_record_id?: string; order_id?: string; message?: string }
}> {
  return storefrontPost('/api/checkout/razorpay/verify', payload)
}

export function createStripePayment(payload: {
  order_id: string
  email: string
}): Promise<{ ok: boolean; status: number; body: Partial<StripePaymentStart> & { message?: string } }> {
  return storefrontPost('/api/checkout/stripe', payload)
}

export async function checkout(cartId: string, input: CheckoutInput): Promise<StoreOrder> {
  const address = { ...input, country_code: (input.country_code || 'in').toLowerCase() }
  // Cart metadata replaces wholesale; keep the prepared checkout snapshot and
  // add the payment marker the order-placed subscriber reads.
  const current = await getCart(cartId)

  await call(`/store/carts/${cartId}`, {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      shipping_address: address,
      billing_address: address,
      metadata: {
        ...(current.metadata ?? {}),
        payment_method: input.payment_method ?? 'manual',
      },
    }),
  })

  const { shipping_options } = await call<{ shipping_options: { id: string }[] }>(
    `/store/shipping-options?cart_id=${cartId}`
  )
  if (!shipping_options.length) throw new Error('No shipping option is available for this address.')

  await call(`/store/carts/${cartId}/shipping-methods`, {
    method: 'POST',
    body: JSON.stringify({ option_id: shipping_options[0].id }),
  })

  const { payment_collection } = await call<{ payment_collection: { id: string } }>(
    '/store/payment-collections',
    { method: 'POST', body: JSON.stringify({ cart_id: cartId }) }
  )
  await call(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    method: 'POST',
    body: JSON.stringify({ provider_id: 'pp_system_default' }),
  })

  const result = await call<{ type: string; order?: StoreOrder; error?: { message: string } }>(
    `/store/carts/${cartId}/complete`,
    { method: 'POST' }
  )
  if (result.type !== 'order' || !result.order) {
    throw new Error(result.error?.message || 'The order could not be placed.')
  }
  return result.order
}
