const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

export type SupplierProfile = {
  id: string
  company_name: string
  contact_name: string | null
  email: string
  phone: string | null
  pan: string | null
  gstin: string | null
  address: string | null
  city: string | null
  state: string | null
  country_code: string
  postal_code: string | null
  status: string
  login_email: string | null
  created_at: string
}

export async function loginSupplier(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${backend}/auth/supplier/emailpass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const body = await res.json().catch(() => ({}))
  return typeof body.token === 'string' ? body.token : null
}

export async function getSupplierProfile(token: string): Promise<SupplierProfile | null> {
  const res = await fetch(`${backend}/supplier/me`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  const body = await res.json().catch(() => ({}))
  return body.supplier ?? null
}
