import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { retryNotification } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  if (!id) return NextResponse.redirect(new URL('/notifications', req.url), 303)

  const result = await retryNotification(token, id)
  const url = new URL('/notifications', req.url)
  if ('error' in result) {
    url.searchParams.set('retry_error', result.error)
  } else {
    url.searchParams.set('dispatched', `${result.result.sent} sent, ${result.result.failed} failed`)
  }
  return NextResponse.redirect(url, 303)
}
