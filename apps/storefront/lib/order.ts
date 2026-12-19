// Guest order tracking: looks up an order by id + checkout email.
export type OrderShipment = {
  id: string
  vendor_name: string
  carrier: string
  tracking_number: string
  tracking_url: string | null
  status: string
  items: { title: string; quantity: number }[]
  events: {
    id: string
    status: string
    location: string | null
    note: string | null
    source: string
    created_at: string
  }[]
}

export type OrderStatus = {
  id: string
  display_id: number
  status: string
  created_at: string
  currency_code: string
  total: number
  payable?: boolean
  payable_provider?: 'stripe' | 'razorpay' | null
  items: { title: string; quantity: number; total: number }[]
  shipments: OrderShipment[]
  exceptions?: {
    id: string
    shipment_id: string | null
    kind: string
    status: string
    note: string
    resolution: string | null
    resolved_at: string | null
    created_at: string
  }[]
  finance?: {
    charge_currency: string
    display_currency: string
    exchange_rate: number
    rate_source: string
    destination_country_code: string | null
    breakdown: {
      product_total: number
      shipping_total: number
      handling_total: number
      tax_total: number
      duty_estimate: number
      grand_total: number
    }
    display_totals: Record<string, number> | null
  } | null
}

/** Returns null when the order/email pair doesn't match or the backend is down. */
export async function fetchOrderStatus(id: string, email: string): Promise<OrderStatus | null> {
  const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!base || !key) return null

  try {
    const res = await fetch(
      `${base.replace(/\/$/, '')}/store/order-status/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`,
      { headers: { 'x-publishable-api-key': key }, cache: 'no-store' }
    )
    if (!res.ok) return null
    const json = await res.json()
    return json.order ?? null
  } catch {
    return null
  }
}
