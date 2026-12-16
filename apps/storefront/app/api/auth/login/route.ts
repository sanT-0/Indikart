import { NextResponse } from 'next/server'
import { BUYER_COOKIE, storeFetch } from '@/lib/auth'

export async function POST(req: Request) {
  const form = await req.formData()
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const nextRaw = String(form.get('next') ?? '')
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/account'

  let result: { ok: boolean; status: number; body: any }
  try {
    result = await storeFetch('/auth/customer/emailpass', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  } catch {
    return NextResponse.redirect(new URL('/login?error=backend', req.url), 303)
  }
  const token = result.ok && typeof result.body.token === 'string' ? result.body.token : null
  if (!token) {
    return NextResponse.redirect(new URL('/login?error=1', req.url), 303)
  }

  const res = NextResponse.redirect(new URL(next, req.url), 303)
  res.cookies.set(BUYER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return res
}
