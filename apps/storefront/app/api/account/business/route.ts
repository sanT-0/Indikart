import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const payload = {
    company_name: String(form.get('company_name') ?? '').trim(),
    business_type: String(form.get('business_type') ?? '').trim(),
    registration_number: String(form.get('registration_number') ?? '').trim(),
    tax_id: String(form.get('tax_id') ?? '').trim(),
    country_code: String(form.get('country_code') ?? '').trim().toUpperCase(),
    website: String(form.get('website') ?? '').trim(),
    contact_name: String(form.get('contact_name') ?? '').trim(),
    contact_phone: String(form.get('contact_phone') ?? '').trim(),
  }
  if (!payload.company_name) {
    return NextResponse.redirect(new URL('/account/business?error=company', req.url), 303)
  }

  try {
    const res = await storeFetch(
      '/store/account/business',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    )
    if (!res.ok) {
      return NextResponse.redirect(new URL('/account/business?error=invalid', req.url), 303)
    }
  } catch {
    return NextResponse.redirect(new URL('/account/business?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL('/account/business?saved=1', req.url), 303)
}
