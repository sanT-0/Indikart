import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { setAdminProductStatus } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const status = String(form.get('status') ?? '')

  if (!token || !id || (status !== 'published' && status !== 'draft')) {
    return NextResponse.redirect(new URL('/products?error=1', req.url), 303)
  }

  const ok = await setAdminProductStatus(token, id, status)
  return NextResponse.redirect(new URL(ok ? '/products?updated=1' : '/products?error=1', req.url), 303)
}
