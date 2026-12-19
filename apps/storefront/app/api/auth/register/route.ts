import { NextResponse } from 'next/server'
import { BUYER_COOKIE, storeFetch } from '@/lib/auth'

export async function POST(req: Request) {
  const form = await req.formData()
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const firstName = String(form.get('first_name') ?? '').trim().slice(0, 120)
  const lastName = String(form.get('last_name') ?? '').trim().slice(0, 120)

  if (!email.includes('@') || password.length < 8) {
    return NextResponse.redirect(new URL('/register?error=invalid', req.url), 303)
  }

  try {
    const registered = await storeFetch('/auth/customer/emailpass/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    if (!registered.ok || typeof registered.body.token !== 'string') {
      return NextResponse.redirect(new URL('/register?error=taken', req.url), 303)
    }

    const created = await storeFetch(
      '/store/customers',
      {
        method: 'POST',
        body: JSON.stringify({
          email,
          first_name: firstName || null,
          last_name: lastName || null,
        }),
      },
      registered.body.token
    )
    if (!created.ok) {
      return NextResponse.redirect(new URL('/register?error=1', req.url), 303)
    }

    // Sign in again so the token carries the new customer id as its actor.
    const login = await storeFetch('/auth/customer/emailpass', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    const token = login.ok && typeof login.body.token === 'string' ? login.body.token : null
    if (!token) {
      return NextResponse.redirect(new URL('/login?created=1', req.url), 303)
    }

    // Best-effort welcome email (Phase 7 outbox) with the customer-actor token;
    // never blocks registration.
    try {
      await storeFetch(
        '/store/account/welcome',
        { method: 'POST', body: JSON.stringify({ email }) },
        token
      )
    } catch {
      // ignore
    }

    const res = NextResponse.redirect(new URL('/account', req.url), 303)
    res.cookies.set(BUYER_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return res
  } catch {
    return NextResponse.redirect(new URL('/register?error=backend', req.url), 303)
  }
}
