import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { respondVendorAcceptance } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

function back(req: Request, key: string, value: string) {
  const url = new URL('/orders', req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

// Vendor accepts or rejects a new marketplace order.
export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const orderId = String(form.get('order_id') ?? '').trim()
  const status = String(form.get('status') ?? '').trim()
  const reason = String(form.get('reason') ?? '').trim()
  if (!orderId || (status !== 'accepted' && status !== 'rejected')) {
    return back(req, 'accept_error', 'Invalid acceptance action.')
  }
  if (status === 'rejected' && !reason) {
    return back(req, 'accept_error', 'A reason is required to reject an order.')
  }

  const result = await respondVendorAcceptance(
    token,
    orderId,
    status,
    status === 'rejected' ? reason : undefined
  )
  if ('error' in result) return back(req, 'accept_error', result.error)
  return back(req, status === 'accepted' ? 'accepted' : 'rejected', '1')
}
