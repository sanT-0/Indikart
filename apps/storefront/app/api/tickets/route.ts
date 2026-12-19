import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Creates a buyer support ticket. The backend validates + numbers it.
export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) {
    return NextResponse.redirect(new URL('/login?next=/account/tickets', req.url), 303)
  }

  const form = await req.formData()
  const subject = String(form.get('subject') ?? '')
  const body = String(form.get('body') ?? '')
  const orderId = String(form.get('order_id') ?? '')

  const result = await storeFetch(
    '/store/tickets',
    {
      method: 'POST',
      body: JSON.stringify({ subject, body, order_id: orderId || null }),
    },
    token
  )

  const back = new URL(
    result.ok
      ? `/account/tickets?created=${encodeURIComponent(String(result.body?.ticket?.number ?? ''))}`
      : `/account/tickets?error=${encodeURIComponent(String(result.body?.message ?? 'Could not create ticket.'))}`,
    req.url
  )
  return NextResponse.redirect(back, 303)
}
