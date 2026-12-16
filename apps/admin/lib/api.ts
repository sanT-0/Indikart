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

export type AdminOrderFinance = {
  charge_currency: string
  display_currency: string
  exchange_rate: number
  rate_source: string
  destination_country_code: string | null
  breakdown: {
    product_total: number
    shipping_total: number
    handling_total: number
    tax_total: number
    duty_estimate: number
    grand_total: number
  }
  display_totals: Record<string, number> | null
}

export type AdminOrderDetail = {
  order: Omit<AdminOrder, 'items'> & {
    item_total: number
    shipping_total: number
    tax_total: number | null
    shipping_address: {
      first_name: string | null
      last_name: string | null
      address_1: string | null
      city: string | null
      province: string | null
      postal_code: string | null
      country_code: string | null
    } | null
    items: {
      id: string
      title: string
      product_id: string
      variant_id: string | null
      quantity: number
      unit_price: number
      total: number
      line_extension: Record<string, any> | null
    }[]
  }
  finance: AdminOrderFinance | null
  line_extensions: Record<string, any>[]
  status_history: {
    id: string
    scope: string
    status: string
    note: string | null
    changed_by: string | null
    created_at: string
  }[]
}

export async function getAdminOrder(token: string, id: string): Promise<AdminOrderDetail | null> {
  const res = await fetch(`${backend}/admin/orders/${encodeURIComponent(id)}`, {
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

export type AdminBuyer = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  company_name: string | null
  buyer_type: 'individual' | 'business'
  preferred_country: string | null
  preferred_currency: string | null
  created_at: string
  business: {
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
  } | null
}

export type AdminSupplier = {
  id: string
  company_name: string
  contact_name: string | null
  email: string
  phone: string | null
  pan: string | null
  gstin: string | null
  city: string | null
  state: string | null
  country_code: string
  status: string
  login_email: string | null
  created_at: string
}

export async function getAdminBuyers(token: string): Promise<{ buyers: AdminBuyer[]; count: number } | null> {
  const res = await fetch(`${backend}/admin/buyers`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function verifyBuyerBusiness(
  token: string,
  customerId: string,
  action: 'approve' | 'reject',
  reason?: string
): Promise<boolean> {
  const res = await fetch(`${backend}/admin/buyers/${encodeURIComponent(customerId)}/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, reason }),
    cache: 'no-store',
  })
  return res.ok
}

export async function getAdminSuppliers(token: string): Promise<{ suppliers: AdminSupplier[] } | null> {
  const res = await fetch(`${backend}/admin/suppliers`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function createAdminSupplier(
  token: string,
  input: Record<string, string>
): Promise<{ supplier: AdminSupplier } | { error: string }> {
  const res = await fetch(`${backend}/admin/suppliers`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not create the supplier.') }
  return body
}


export type AdminCatalogue = {
  countries: {
    code: string
    name: string
    currency_code: string
    dial_code: string | null
    is_active: boolean
    is_export_destination: boolean
    default_shipping_min_days: number | null
    default_shipping_max_days: number | null
    duty_display_text: string | null
    sort_order: number
  }[]
  currencies: {
    code: string
    name: string
    symbol: string
    rate_to_inr: number | string
    rate_source: string
    rate_updated_at: string | null
    is_active: boolean
  }[]
  units: { code: string; name: string; symbol: string | null; is_active: boolean; sort_order: number }[]
  categories: {
    id: string
    parent_id: string | null
    name: string
    slug: string
    description: string | null
    sort_order: number
    is_active: boolean
  }[]
}

export async function getAdminCatalogue(token: string): Promise<AdminCatalogue | null> {
  const res = await fetch(`${backend}/admin/catalogue`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function saveAdminCatalogue(
  token: string,
  input: { entity: string; action: string; data: Record<string, unknown> }
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/catalogue`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save.') }
  return { ok: true }
}

export type AdminPriceRule = {
  id: string
  product_id: string
  product_title: string
  product_handle: string | null
  vendor_id: string | null
  kind: string
  buyer_type: string
  min_qty: number
  max_qty: number | null
  unit_price: number
  currency_code: string
  valid_from: string | null
  valid_until: string | null
  status: string
  rejection_reason: string | null
  created_at: string
  base_prices: { currency: string; amount: number }[]
}

export type AdminPricing = {
  rules: AdminPriceRule[]
  policy: Record<string, any>
  vendor_policies: {
    id: string
    vendor_id: string
    max_discount_pct: number | null
    can_offer_tiers: boolean
    can_offer_rfq: boolean
    can_negotiate: boolean
    tier_max_count: number | null
  }[]
  vendors: { id: string; company_name: string }[]
}

export async function getAdminPricing(token: string): Promise<AdminPricing | null> {
  const res = await fetch(`${backend}/admin/pricing`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function postAdminPricing(
  token: string,
  input: Record<string, unknown>
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/pricing`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save.') }
  return { ok: true }
}

export type AdminRfqSummary = {
  id: string
  number: string
  status: string
  created_at: string
  contact_email: string
  company_name: string | null
  contact_name: string | null
  buyer_type: string
  destination_country: string
  target_currency: string
  incoterms: string | null
  path_reason: string | null
  assigned_vendor_id: string | null
  assigned_vendor_name: string | null
  assigned_user_id: string | null
  converted_order_id: string | null
  items: {
    id: string
    title: string
    quantity: number
    unit_code: string
    vendor_id: string | null
    vendor_name: string | null
  }[]
  latest_quotation: {
    id: string
    version: number
    status: string
    total_inr: number | string
    display_currency: string
    vendor_id: string | null
    vendor_name: string | null
    valid_until: string
  } | null
}

export type AdminRfqQuotation = {
  id: string
  rfq_id: string
  vendor_id: string | null
  vendor_name: string | null
  version: number
  status: string
  created_by_type: string
  created_by_email: string | null
  display_currency: string
  fx_rate_to_inr: number
  subtotal_inr: number | string
  shipping_inr: number | string
  handling_inr: number | string
  duty_inr: number | string
  tax_inr: number | string
  total_inr: number | string
  incoterms: string | null
  delivery_min_days: number | null
  delivery_max_days: number | null
  delivery_text: string | null
  valid_until: string
  notes: string | null
  terms: string | null
  expired: boolean
  created_at: string
  created_by_id: string | null
  items: {
    id: string
    rfq_item_id: string | null
    title: string
    quantity: number
    unit_price: number | string
    line_total: number | string
    lead_time_days: number | null
  }[]
}

export type AdminRfqDetail = {
  rfq: {
    id: string
    number: string
    status: string
    created_at: string
    customer_id: string | null
    contact_email: string
    contact_name: string | null
    company_name: string | null
    contact_phone: string | null
    buyer_type: string
    destination_country: string
    destination_city: string | null
    destination_postal_code: string | null
    shipping_address: Record<string, string | null> | null
    incoterms: string | null
    target_currency: string
    fx_rate_to_inr: number
    path_reason: string | null
    source: string
    assigned_vendor_id: string | null
    assigned_vendor_name: string | null
    assigned_user_id: string | null
    notes: string | null
    converted_order_id: string | null
    converted_at: string | null
    converted_order_display_id: number | null
  }
  items: {
    id: string
    product_id: string
    variant_id: string | null
    vendor_id: string | null
    vendor_name: string | null
    title: string
    handle: string | null
    quantity: number
    unit_code: string
    retail_price: number | string
    line_reason: string | null
    notes: string | null
  }[]
  quotations: AdminRfqQuotation[]
  events: {
    id: string
    quotation_id: string | null
    event: string
    actor_type: string
    actor_id: string | null
    actor_email: string | null
    note: string | null
    data: Record<string, unknown> | null
    created_at: string
  }[]
  attachments: {
    id: string
    file_name: string
    mime_type: string
    byte_size: number
    created_at: string
  }[]
}

export async function getAdminRfqs(
  token: string,
  status?: string
): Promise<{ rfqs: AdminRfqSummary[]; count: number } | null> {
  const qs = new URLSearchParams()
  if (status) qs.set('status', status)
  const res = await fetch(`${backend}/admin/rfqs?${qs}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminRfqDetail(token: string, id: string): Promise<AdminRfqDetail | null> {
  const res = await fetch(`${backend}/admin/rfqs/${encodeURIComponent(id)}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminRfqOperators(
  token: string
): Promise<{ operators: { id: string; email: string; role: string }[] } | null> {
  const res = await fetch(`${backend}/admin/rfqs/operators`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

async function adminRfqPost(
  token: string,
  path: string,
  payload: Record<string, unknown>
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save.') }
  return { ok: true }
}

export function adminAssignRfq(token: string, id: string, input: Record<string, unknown>) {
  return adminRfqPost(token, `/admin/rfqs/${encodeURIComponent(id)}/assign`, input)
}

export function adminQuoteRfq(token: string, id: string, input: Record<string, unknown>) {
  return adminRfqPost(token, `/admin/rfqs/${encodeURIComponent(id)}/quotations`, input)
}

export function adminOverrideRfq(token: string, id: string, input: Record<string, unknown>) {
  return adminRfqPost(token, `/admin/rfqs/${encodeURIComponent(id)}/override`, input)
}

export function adminExpireRfqs(token: string) {
  return adminRfqPost(token, '/admin/rfqs/expire', {})
}
