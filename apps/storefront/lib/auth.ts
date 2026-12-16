import { cookies } from 'next/headers'

const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL?.replace(/\/$/, '')
const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY

export const BUYER_COOKIE = 'indikartz_buyer_token'

export type BuyerAddress = {
  id: string
  address_name: string | null
  first_name: string | null
  last_name: string | null
  company: string | null
  address_1: string | null
  address_2: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  country_code: string | null
  phone: string | null
  is_default_shipping: boolean
  is_default_billing: boolean
}

export type BuyerCustomer = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  company_name: string | null
  addresses: BuyerAddress[]
}

export type BuyerProfile = {
  customer_id: string
  buyer_type: 'individual' | 'business'
  phone: string | null
  preferred_country: string | null
  preferred_currency: string | null
}

export type BusinessProfile = {
  id: string
  company_name: string
  business_type: string | null
  registration_number: string | null
  tax_id: string | null
  country_code: string | null
  website: string | null
  contact_name: string | null
  contact_phone: string | null
  verified: boolean
  verified_at: string | null
}

export type Account = {
  customer: BuyerCustomer
  profile: BuyerProfile
  business: BusinessProfile | null
}

export async function storeFetch(
  path: string,
  init: RequestInit = {},
  token?: string
): Promise<{ ok: boolean; status: number; body: any }> {
  if (!base || !key) throw new Error('The store is not connected to a backend yet.')
  const res = await fetch(`${base}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-publishable-api-key': key,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  })
  const body = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, body }
}

export async function getBuyerToken(): Promise<string | null> {
  return (await cookies()).get(BUYER_COOKIE)?.value ?? null
}

export async function getAccount(): Promise<Account | null> {
  const token = await getBuyerToken()
  if (!token) return null
  try {
    const [me, profile] = await Promise.all([
      storeFetch('/store/customers/me', {}, token),
      storeFetch('/store/account/profile', {}, token),
    ])
    if (!me.ok || !profile.ok) return null
    const selected = (me.body.customer?.addresses ?? []).map((a: BuyerAddress) => ({
      id: a.id,
      address_name: a.address_name,
      first_name: a.first_name,
      last_name: a.last_name,
      company: a.company,
      address_1: a.address_1,
      address_2: a.address_2,
      city: a.city,
      province: a.province,
      postal_code: a.postal_code,
      country_code: a.country_code,
      phone: a.phone,
      is_default_shipping: a.is_default_shipping,
      is_default_billing: a.is_default_billing,
    }))
    return {
      customer: { ...me.body.customer, addresses: selected },
      profile: profile.body.profile,
      business: profile.body.business ?? null,
    }
  } catch {
    return null
  }
}
