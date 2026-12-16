import { NextResponse } from 'next/server'
import { loginAdmin } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const form = await req.formData()
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')

  const token = email && password ? await loginAdmin(email, password) : null
  if (!token) {
    return NextResponse.redirect(new URL('/login?error=1', req.url), 303)
  }

  const res = NextResponse.redirect(new URL('/', req.url), 303)
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  })
  return res
}