import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { saveAdminShippingRule } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'
import { parseShippingForm } from '@/lib/shipping-form'

function redirectTo(req: Request, key: string, value: string) {
  const url = new URL('/shipping', req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const parsed = parseShippingForm(await req.formData())
  if (!parsed.ok) return redirectTo(req, 'error', parsed.error)

  let result: { ok: true } | { error: string }
  try {
    result = await saveAdminShippingRule(token, parsed.payload)
  } catch {
    return redirectTo(req, 'error', 'Backend unavailable. Try again.')
  }
  if ('error' in result) return redirectTo(req, 'error', result.error)
  return redirectTo(req, 'saved', parsed.payload.country_code)
}
