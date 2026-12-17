import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { retryPayment } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const url = new URL('/payments', req.url)
  if (!id) return NextResponse.redirect(url, 303)

  const result = await retryPayment(token, id)
  if ('error' in result) {
    url.searchParams.set('retry_error', result.error)
  } else {
    url.searchParams.set('retry_ok', id.slice(-8))
  }
  return NextResponse.redirect(url, 303)
}
