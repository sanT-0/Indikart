// Guest order tracking: looks up an order by id + checkout email.
export type OrderShipment = {
  vendor_name: string
  carrier: string
  tracking_number: string
  tracking_url: string | null
  status: string
}

export type OrderStatus = {
  id: string
  display_id: number
  status: string
  created_at: string
  currency_code: string
  total: number
  items: { title: string; quantity: number; total: number }[]
  shipments: OrderShipment[]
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
