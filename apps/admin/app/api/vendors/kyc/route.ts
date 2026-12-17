import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { setAdminVendorKyc } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const vendorId = String(form.get('vendor_id') ?? '')
  const status = String(form.get('status') ?? '')
  const reason = String(form.get('reason') ?? '').trim()
  if (!vendorId || !status) {
    return NextResponse.redirect(new URL('/vendors?error=invalid', req.url), 303)
  }

  try {
    const result = await setAdminVendorKyc(token, vendorId, { status, reason: reason || undefined })
    if ('error' in result) {
      return NextResponse.redirect(
        new URL(`/vendors?error=${encodeURIComponent(result.error)}`, req.url),
        303
      )
    }
  } catch {
    return NextResponse.redirect(new URL('/vendors?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL(`/vendors?saved=kyc-${status}`, req.url), 303)
}
