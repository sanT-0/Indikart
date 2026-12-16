import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { markAdminPayout } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const status = String(form.get('status') ?? '')

  if (!token || !id || (status !== 'completed' && status !== 'failed')) {
    return NextResponse.redirect(new URL('/payouts?error=1', req.url), 303)
  }

  const ok = await markAdminPayout(token, id, status)
  return NextResponse.redirect(new URL(ok ? '/payouts?updated=1' : '/payouts?error=1', req.url), 303)
}
