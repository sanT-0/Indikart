import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { shipVendorOrder } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const form = await req.formData()
  const orderId = String(form.get('order_id') ?? '')
  const carrier = String(form.get('carrier') ?? '').trim()
  const trackingNumber = String(form.get('tracking_number') ?? '').trim()
  const trackingUrl = String(form.get('tracking_url') ?? '').trim()
  const status = String(form.get('status') ?? 'shipped')
  const shipmentId = String(form.get('shipment_id') ?? '').trim()

  if (!token || !orderId || !carrier || !trackingNumber) {
    return NextResponse.redirect(new URL('/orders?ship_error=1', req.url), 303)
  }

  const payload: Parameters<typeof shipVendorOrder>[2] = {
    carrier,
    tracking_number: trackingNumber,
    tracking_url: trackingUrl || undefined,
    status: status === 'delivered' ? 'delivered' : 'shipped',
  }
  const eventStatus = String(form.get('event_status') ?? '').trim()
  if (eventStatus) {
    payload.event = {
      status: eventStatus,
      location: String(form.get('event_location') ?? '').trim() || undefined,
      note: String(form.get('event_note') ?? '').trim() || undefined,
    }
  }
  if (shipmentId) {
    payload.shipment_id = shipmentId
  } else {
    const itemIds = form.getAll('item_id')
    const quantities = form.getAll('item_quantity')
    if (itemIds.length > 0) {
      // Explicit item list creates a new split shipment; zero rows are sent so
      // the backend can report "select at least one item".
      payload.items = itemIds
        .map((itemId, index) => ({
          order_line_item_id: String(itemId ?? ''),
          quantity: Number(quantities[index] ?? 0),
        }))
        .filter((item) => item.order_line_item_id && item.quantity > 0)
    }
  }

  const result = await shipVendorOrder(token, orderId, payload)
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/orders?ship_error=${encodeURIComponent(result.error)}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL('/orders?shipped=1', req.url), 303)
}
