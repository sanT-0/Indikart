import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { testShippingProvider } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

function redirectTo(req: Request, key: string, value: string) {
  const url = new URL('/shipping', req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const provider = String(form.get('provider') ?? 'manual')
  const countryCode = String(form.get('country_code') ?? '').trim().toUpperCase()
  const weightKg = Number(form.get('weight_kg'))
  const serviceLevel = String(form.get('service_level') ?? '').trim()

  const result = await testShippingProvider(token, {
    provider,
    country_code: countryCode,
    weight_kg: weightKg,
    ...(serviceLevel ? { service_level: serviceLevel } : {}),
  })
  if ('error' in result) return redirectTo(req, 'provider_error', result.error)

  const { provider: name, rates } = result.result
  return redirectTo(
    req,
    'provider_test',
    `${name} · ${rates.length} quotes · label + tracking mocked OK`
  )
}
