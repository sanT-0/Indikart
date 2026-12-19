import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { dispatchNotifications } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const result = await dispatchNotifications(token)
  if ('error' in result) {
    const url = new URL('/notifications', req.url)
    url.searchParams.set('retry_error', result.error)
    return NextResponse.redirect(url, 303)
  }
  const url = new URL('/notifications', req.url)
  url.searchParams.set('dispatched', `${result.result.sent} sent, ${result.result.failed} failed`)
  return NextResponse.redirect(url, 303)
}
