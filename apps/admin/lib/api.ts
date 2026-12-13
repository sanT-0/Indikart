import type { AdminRole } from './rbac'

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
  shipments: {
    vendor_name: string
    carrier: string
    tracking_number: string
    tracking_url: string | null
    status: string
    shipped_at: string | null
  }[]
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
  completed_at: string | null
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

export type AdminMe = { id: string; email: string; role: AdminRole }

export type AdminAuditLog = {
  id: string
  actor_id: string
  actor_email: string
  role: string
  action: string
  entity: string
  entity_id: string | null
  details: Record<string, unknown> | null
  created_at: string
}

export async function loginAdmin(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${backend}/auth/user/emailpass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const body = await res.json().catch(() => ({}))
  return typeof body.token === 'string' ? body.token : null
}

export async function getAdminMe(token: string): Promise<AdminMe | null> {
  const res = await fetch(`${backend}/admin/me`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminAudit(token: string): Promise<{ logs: AdminAuditLog[]; count: number } | null> {
  const res = await fetch(`${backend}/admin/audit?limit=200`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminDashboard(token: string): Promise<AdminDashboard | null> {
  const res = await fetch(`${backend}/admin/dashboard`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

/** Streams the order paperwork PDF from the backend (GST invoice, commercial invoice, packing list). */
export async function fetchOrderDocument(token: string, id: string, kind: string): Promise<Response> {
  return fetch(`${backend}/admin/orders/${id}/documents?kind=${encodeURIComponent(kind)}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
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
export type AdminProduct = {
  id: string
  title: string
  handle: string
  status: string
  thumbnail: string | null
  vendor: { id: string; company_name: string } | null
  variants: { prices: { amount: number; currency_code: string }[] }[]
}

export async function getAdminProducts(
  token: string,
  params?: { status?: string; limit?: number }
): Promise<{ products: AdminProduct[]; count: number } | null> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  qs.set('limit', String(params?.limit ?? 100))
  qs.set(
    'fields',
    'id,title,handle,status,thumbnail,vendor.id,vendor.company_name,variants.prices.amount,variants.prices.currency_code'
  )
  const res = await fetch(`${backend}/admin/products?${qs}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}


export async function runAdminPayoutCycle(
  token: string
): Promise<{ orders_settled: number; payouts: AdminPayout[] } | { error: string }> {
  const res = await fetch(`${backend}/admin/payouts/run`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not run the payout cycle.') }
  return body
}

export async function markAdminPayout(
  token: string,
  id: string,
  status: 'completed' | 'failed'
): Promise<boolean> {
  const res = await fetch(`${backend}/admin/payouts/${id}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
    cache: 'no-store',
  })
  return res.ok
}

export async function moderateAdminProduct(
  token: string,
  id: string,
  input: {
    status?: 'published' | 'draft'
    reason?: string
    price_inr?: number
    price_usd?: number
    stock?: number
  }
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/products/${id}/moderate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not update the product.') }
  return { ok: true }
}
