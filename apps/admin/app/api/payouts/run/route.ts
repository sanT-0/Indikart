import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { runAdminPayoutCycle } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url), 303)
  }

  const result = await runAdminPayoutCycle(token)
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/payouts?error=${encodeURIComponent(result.error)}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL(`/payouts?ran=${result.orders_settled}`, req.url), 303)
}
