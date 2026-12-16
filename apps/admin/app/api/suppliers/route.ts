import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createAdminSupplier } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const input: Record<string, string> = {}
  for (const key of [
    'company_name',
    'contact_name',
    'email',
    'password',
    'phone',
    'pan',
    'gstin',
    'address',
    'city',
    'state',
    'country_code',
    'postal_code',
  ]) {
    input[key] = String(form.get(key) ?? '').trim()
  }

  let result: { supplier?: unknown; error?: string }
  try {
    result = await createAdminSupplier(token, input)
  } catch {
    return NextResponse.redirect(new URL('/suppliers?error=backend', req.url), 303)
  }
  if (!('supplier' in result)) {
    return NextResponse.redirect(
      new URL(`/suppliers?error=${encodeURIComponent(result.error ?? 'save')}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL('/suppliers?saved=1', req.url), 303)
}
