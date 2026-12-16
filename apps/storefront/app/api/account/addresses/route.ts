import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

function addressFields(form: FormData) {
  return {
    address_name: String(form.get('address_name') ?? '').trim().slice(0, 60) || null,
    first_name: String(form.get('first_name') ?? '').trim().slice(0, 120) || null,
    last_name: String(form.get('last_name') ?? '').trim().slice(0, 120) || null,
    company: String(form.get('company') ?? '').trim().slice(0, 160) || null,
    address_1: String(form.get('address_1') ?? '').trim().slice(0, 200),
    address_2: String(form.get('address_2') ?? '').trim().slice(0, 200) || null,
    city: String(form.get('city') ?? '').trim().slice(0, 120),
    province: String(form.get('province') ?? '').trim().slice(0, 120) || null,
    postal_code: String(form.get('postal_code') ?? '').trim().slice(0, 30) || null,
    country_code: String(form.get('country_code') ?? 'in').trim().toLowerCase().slice(0, 2),
    phone: String(form.get('phone') ?? '').trim().slice(0, 40) || null,
    is_default_shipping: form.get('is_default_shipping') === 'on',
    is_default_billing: form.get('is_default_billing') === 'on',
  }
}

export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const fields = addressFields(await req.formData())
  if (!/^[a-z]{2}$/.test(fields.country_code) || !fields.address_1 || !fields.city) {
    return NextResponse.redirect(new URL('/account/addresses?error=invalid', req.url), 303)
  }

  try {
    const res = await storeFetch(
      '/store/customers/me/addresses',
      { method: 'POST', body: JSON.stringify(fields) },
      token
    )
    if (!res.ok) {
      return NextResponse.redirect(new URL('/account/addresses?error=save', req.url), 303)
    }
  } catch {
    return NextResponse.redirect(new URL('/account/addresses?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL('/account/addresses?saved=1', req.url), 303)
}
