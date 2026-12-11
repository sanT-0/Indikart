const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

export type VendorProduct = {
  id: string
  title: string
  handle: string
  status: string
  thumbnail: string | null
  price_inr: number
  price_usd: number
}

export type VendorOrder = {
  id: string
  display_id: number
  status: string
  created_at: string
  currency_code: string
  total: number
  items: { title: string; quantity: number; total: number }[]
}

export type VendorPayout = {
  id: string
  gross_amount: number | string
  commission_amount: number | string
  tds_amount: number | string
  net_amount: number | string
  period_start: string
  period_end: string
  status: string
}

export type VendorProfile = {
  id: string
  company_name: string
  kyc_status: string
  commission_rate: number
  payout_schedule: string
  fulfillment_type: string
  gstin: string
  pan: string
  iec: string | null
  address: Record<string, any>
  shipping_origin: Record<string, any>
  capabilities: Record<string, any>
  ratings: Record<string, any>
  login_email: string | null
  bank: {
    account_holder_name: string
    account_last4: string
    ifsc_code: string
    bank_name: string
  } | null
}

export type VendorDashboard = {
  vendor: VendorProfile
  products: VendorProduct[]
  orders: VendorOrder[]
  payouts: VendorPayout[]
}

export async function loginVendor(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${backend}/auth/vendor/emailpass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const body = await res.json().catch(() => ({}))
  return typeof body.token === 'string' ? body.token : null
}

export async function getVendorDashboard(token: string): Promise<VendorDashboard | null> {
  const res = await fetch(`${backend}/vendor/me`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}
