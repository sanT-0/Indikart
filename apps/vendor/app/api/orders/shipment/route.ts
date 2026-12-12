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

  if (!token || !orderId || !carrier || !trackingNumber) {
    return NextResponse.redirect(new URL('/orders?ship_error=1', req.url), 303)
  }

  const result = await shipVendorOrder(token, orderId, {
    carrier,
    tracking_number: trackingNumber,
    tracking_url: trackingUrl || undefined,
    status: status === 'delivered' ? 'delivered' : 'shipped',
  })
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/orders?ship_error=${encodeURIComponent(result.error)}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL('/orders?shipped=1', req.url), 303)
}
