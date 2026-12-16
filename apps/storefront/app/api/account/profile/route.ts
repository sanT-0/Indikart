import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const firstName = String(form.get('first_name') ?? '').trim().slice(0, 120) || null
  const lastName = String(form.get('last_name') ?? '').trim().slice(0, 120) || null
  const phone = String(form.get('phone') ?? '').trim().slice(0, 40)
  const country = String(form.get('preferred_country') ?? '').trim().toUpperCase()
  const currency = String(form.get('preferred_currency') ?? '').trim().toUpperCase()

  try {
    const [customer, profile] = await Promise.all([
      storeFetch(
        '/store/customers/me',
        {
          method: 'POST',
          body: JSON.stringify({ first_name: firstName, last_name: lastName, phone: phone || null }),
        },
        token
      ),
      storeFetch(
        '/store/account/profile',
        {
          method: 'POST',
          body: JSON.stringify({
            phone: phone || null,
            preferred_country: country || null,
            preferred_currency: currency || null,
          }),
        },
        token
      ),
    ])
    if (!customer.ok) {
      return NextResponse.redirect(new URL('/account?error=profile', req.url), 303)
    }
    if (!profile.ok) {
      return NextResponse.redirect(new URL('/account?error=preferences', req.url), 303)
    }
  } catch {
    return NextResponse.redirect(new URL('/account?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL('/account?saved=profile', req.url), 303)
}
