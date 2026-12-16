import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyBuyerBusiness } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const customerId = String(form.get('customer_id') ?? '')
  const action = String(form.get('action') ?? '')
  const reason = String(form.get('reason') ?? '')
  if (!customerId || (action !== 'approve' && action !== 'reject')) {
    return NextResponse.redirect(new URL('/buyers?error=invalid', req.url), 303)
  }

  try {
    const ok = await verifyBuyerBusiness(token, customerId, action, reason || undefined)
    if (!ok) return NextResponse.redirect(new URL('/buyers?error=verify', req.url), 303)
  } catch {
    return NextResponse.redirect(new URL('/buyers?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL(`/buyers?saved=${action}`, req.url), 303)
}
