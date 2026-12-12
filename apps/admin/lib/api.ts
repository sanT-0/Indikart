const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

export type AdminOrder = {
  id: string
  display_id: number
  status: string
  created_at: string
  currency_code: string
  total: number
  email: string
  items: { title: string; quantity: number; total: number }[]
}

export type AdminVendor = {
  id: string
  company_name: string
  kyc_status: string
  commission_rate: number
  payout_schedule: string
  fulfillment_type: string
  created_at: string
  products_count: number
  orders_count: number
}

export type AdminPayout = {
  id: string
  vendor_id: string
  vendor_name: string
  gross_amount: number | string
  commission_amount: number | string
  tds_amount: number | string
  net_amount: number | string
  period_start: string
  period_end: string
  status: string
}

export type AdminDashboard = {
  stats: {
    revenue_today: number
    orders_today: number
    active_vendors: number
    pending_payouts: number
  }
  recent_orders: AdminOrder[]
  recent_vendors: AdminVendor[]
  pending_payouts: AdminPayout[]
}

export async function loginAdmin(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${backend}/auth/admin/emailpass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const body = await res.json().catch(() => ({}))
  return typeof body.token === 'string' ? body.token : null
}

export async function getAdminDashboard(token: string): Promise<AdminDashboard | null> {
  const res = await fetch(`${backend}/admin/dashboard`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminOrders(token: string, params?: { status?: string; limit?: number; offset?: number }): Promise<{ orders: AdminOrder[]; count: number } | null> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.limit) qs.set('limit', String(params.limit))
  if (params?.offset) qs.set('offset', String(params.offset))
  const res = await fetch(`${backend}/admin/orders?${qs}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminVendors(token: string, params?: { status?: string; limit?: number; offset?: number }): Promise<{ vendors: AdminVendor[]; count: number } | null> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.limit) qs.set('limit', String(params.limit))
  if (params?.offset) qs.set('offset', String(params.offset))
  const res = await fetch(`${backend}/admin/vendors?${qs}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminPayouts(token: string, params?: { status?: string; limit?: number; offset?: number }): Promise<{ payouts: AdminPayout[]; count: number } | null> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.limit) qs.set('limit', String(params.limit))
  if (params?.offset) qs.set('offset', String(params.offset))
  const res = await fetch(`${backend}/admin/payouts?${qs}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}