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
    id?: string
    vendor_name: string
    carrier: string
    tracking_number: string
    tracking_url: string | null
    status: string
    shipped_at: string | null
    delivered_at?: string | null
    responsibility?: string
    items?: { order_line_item_id: string; title: string; quantity: number }[]
    events?: {
      id: string
      status: string
      location: string | null
      note: string | null
      source: string
      created_at: string
    }[]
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

export type AdminExportOperation = {
  id: string | null
  order_id: string
  status: 'awaiting' | 'docs_approved' | 'dispatched' | 'delivered'
  checklist: {
    commercial_invoice: boolean
    packing_list: boolean
    certificate_of_origin: boolean
    kyc_verified: boolean
  }
  shipping_instructions: string | null
  customs_status: 'pending' | 'cleared' | 'held'
  approved_by: string | null
  approved_at: string | null
  dispatched_at: string | null
  delivered_at: string | null
  updated_by: string | null
  updated_at: string | null
}

export type AdminShipmentException = {
  id: string
  order_id: string
  shipment_id: string | null
  kind: 'delayed' | 'damaged' | 'lost' | 'customs_hold'
  status: 'open' | 'resolved'
  note: string
  resolution: string | null
  reported_by: string | null
  resolved_by: string | null
  resolved_at: string | null
  created_at: string
}

export type AdminExportOpsOrder = {
  order_id: string
  display_id: number
  order_status: string
  created_at: string
  email: string
  currency_code: string
  total: number
  destination_city: string | null
  destination_country: string | null
  business_model: string
  operation: AdminExportOperation
  shipments: {
    id: string
    carrier: string
    tracking_number: string
    status: string
  }[]
  exceptions: AdminShipmentException[]
}

export type AdminExportOpsData = {
  orders: AdminExportOpsOrder[]
  count: number
  counts: {
    total: number
    awaiting: number
    docs_approved: number
    dispatched: number
    delivered: number
    open_exceptions: number
  }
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
  business_model: {
    id: string
    model: 'marketplace' | 'merchant_exporter'
    status: 'assigned' | 'locked'
    assigned_by: string | null
    assigned_at: string | null
    locked_by: string | null
    locked_at: string | null
    previous_model: string | null
    change_reason: string | null
  } | null
  model_history: {
    id: string
    from_model: string | null
    to_model: string
    reason: string
    changed_by: string
    changed_email: string | null
    changed_at: string
  }[]
  merchant_finance: {
    revenue: number
    supplier_cost: number
    shipping_expense: number
    handling_expense: number
    other_expenses: number
    refunds: number
    adjustments: number
    gross_margin: number
    margin_pct: number
    computed_at: string | null
  } | null
  marketplace_ledger: {
    id: string
    vendor_name: string | null
    line_item_id: string
    sale_amount: number
    commission_amount: number
    tds_amount: number
    net_amount: number
    payout_id: string | null
    payout_status: string | null
    status: string
    business_model: string
    currency_code: string
    refund_id: string | null
  }[]
  vendor_acceptances: {
    id: string
    vendor_name: string | null
    status: string
    accepted_at: string | null
    rejected_reason: string | null
  }[]
  supplier_purchase_orders: {
    id: string
    number: string
    supplier_id: string
    supplier_name: string | null
    status: string
    subtotal: number
    shipping_cost: number
    tax_total: number
    total: number
    expected_delivery_date: string | null
    payment_terms: string | null
    notes: string | null
    created_at: string
    items: {
      id: string
      description: string
      quantity: number
      unit_code: string
      unit_cost: number
      line_total: number
      received_qty: number
    }[]
    documents: {
      id: string
      kind: string
      original_name: string
      mime_type: string
      size_bytes: number
      uploaded_by: string | null
      created_at: string
    }[]
    receipts: {
      id: string
      received_at: string
      received_by: string | null
      quality_status: string
      notes: string | null
    }[]
  }[]
  expenses: {
    id: string
    kind: string
    amount: number
    description: string | null
    incurred_at: string | null
    created_at: string
  }[]
  refunds: {
    id: string
    amount: number
    currency_code: string
    reason: string
    kind: string
    status: string
    restock: boolean
    notes: string | null
    approved_by: string | null
    processed_at: string | null
    created_at: string
    items: { id: string; order_line_item_id: string; quantity: number; amount: number }[]
  }[]
  suppliers: { id: string; company_name: string; email: string }[]
  vendors: { id: string; company_name: string; gstin: string; commission_rate: number }[]
  settlement_adjustments: {
    id: string
    vendor_id: string
    vendor_name: string | null
    payout_id: string | null
    refund_id: string | null
    amount: number
    reason: string
    created_by: string | null
    created_at: string
  }[]
  export_operation: AdminExportOperation
  shipment_exceptions: AdminShipmentException[]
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

export type AdminShippingRule = {
  id: string
  country_code: string
  is_allowed: boolean
  shipping_fee: number
  handling_fee: number
  duty_pct: number
  tax_pct: number
  min_days: number | null
  max_days: number | null
  blocked_reason: string | null
  updated_by: string | null
  updated_at: string
}

export type AdminShippingData = {
  rules: AdminShippingRule[]
  countries: {
    code: string
    name: string
    is_active: boolean
    is_export_destination: boolean
    currency_code: string
  }[]
}

export async function getAdminShippingRules(token: string): Promise<AdminShippingData | null> {
  const res = await fetch(`${backend}/admin/shipping-rules`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function saveAdminShippingRule(
  token: string,
  input: Record<string, unknown>
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/shipping-rules`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save the shipping rule.') }
  return { ok: true }
}

export type AdminPayment = {
  id: string
  order_id: string
  order_display_id: number | string | null
  order_total: number | null
  buyer_email: string | null
  provider: string
  provider_reference: string | null
  amount: number
  currency_code: string
  status: string
  failure_reason: string | null
  captured_at: string | null
  created_at: string
  reconciled: boolean | null
}

export async function getAdminPayments(
  token: string,
  status?: string
): Promise<{ payments: AdminPayment[]; recent_webhook_events: any[] } | null> {
  const url = new URL(`${backend}/admin/payments`)
  if (status) url.searchParams.set('status', status)
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export type AdminIntegrations = {
  payments: {
    providers: { name: string; configured: boolean }[]
    webhooks: { provider: string; path: string; secret_configured: boolean }[]
  }
  shipping: { providers: { name: string; configured: boolean }[] }
  email: { driver: string; resend_configured: boolean; support_email: string }
  services: {
    meilisearch: { configured: boolean }
    r2: {
      provider: 's3' | 'local'
      configured: boolean
      missing: string[]
      public_url: string | null
    }
    sentry: { configured: boolean }
  }
}

export async function getAdminIntegrations(token: string): Promise<AdminIntegrations | null> {
  const res = await fetch(`${backend}/admin/settings/integrations`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function retryPayment(token: string, id: string): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/payments/${encodeURIComponent(id)}/retry`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Retry failed.') }
  return { ok: true }
}

export type AdminNotification = {
  id: string
  channel: string
  template: string
  recipient_type: string
  recipient_email: string
  subject: string
  status: 'queued' | 'sent' | 'failed' | 'skipped'
  entity_type: string | null
  entity_id: string | null
  sent_at: string | null
  error: string | null
  created_at: string
}

export async function getAdminNotifications(
  token: string,
  status?: string
): Promise<{ notifications: AdminNotification[]; count: number; counts: Record<string, number> } | null> {
  const url = new URL(`${backend}/admin/notifications`)
  if (status) url.searchParams.set('status', status)
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export type DispatchResult = {
  dispatched: number
  sent: number
  failed: number
  mailer: string
  errors: { id: string; error: string }[]
}

export async function dispatchNotifications(token: string): Promise<{ ok: true; result: DispatchResult } | { error: string }> {
  const res = await fetch(`${backend}/admin/notifications`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Dispatch failed.') }
  return { ok: true, result: body }
}

export async function retryNotification(token: string, id: string): Promise<{ ok: true; result: DispatchResult } | { error: string }> {
  const res = await fetch(`${backend}/admin/notifications/${encodeURIComponent(id)}/retry`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Retry failed.') }
  return { ok: true, result: body }
}

export type ShippingProviderTestResult = {
  provider: string
  country_code: string
  weight_kg: number
  rates: {
    provider: string
    service_level: string
    currency_code: string
    amount: number
    estimated_days_min: number
    estimated_days_max: number
    mock: boolean
  }[]
  label: { label_url: string; mock: boolean }
  tracking: { status: string; location: string; note: string; at: string; mock: boolean }[]
}

export async function getShippingProviders(token: string): Promise<{ name: string; configured: boolean }[]> {
  const res = await fetch(`${backend}/admin/shipping/provider-test`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return []
  const body = await res.json().catch(() => ({}))
  return Array.isArray(body.providers) ? body.providers : []
}

export async function testShippingProvider(
  token: string,
  input: { provider: string; country_code: string; weight_kg: number; service_level?: string }
): Promise<{ ok: true; result: ShippingProviderTestResult } | { error: string }> {
  const res = await fetch(`${backend}/admin/shipping/provider-test`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Provider test failed.') }
  return { ok: true, result: body }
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

async function adminActionPost(
  token: string,
  path: string,
  payload: Record<string, unknown>
): Promise<{ ok: true; data?: any } | { error: string }> {
  const res = await fetch(`${backend}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save.') }
  return { ok: true, data: body }
}

export function adminAssignOrderModel(token: string, orderId: string, model: string, reason?: string) {
  return adminActionPost(token, `/admin/orders/${encodeURIComponent(orderId)}/model`, { model, reason })
}

export function adminLockOrderModel(token: string, orderId: string) {
  return adminActionPost(token, `/admin/orders/${encodeURIComponent(orderId)}/model/lock`, {})
}

export function adminCreatePurchaseOrder(token: string, orderId: string, input: Record<string, unknown>) {
  return adminActionPost(token, `/admin/orders/${encodeURIComponent(orderId)}/purchase-orders`, input)
}

export function adminUpdatePurchaseOrder(token: string, poId: string, status: string) {
  return adminActionPost(token, `/admin/purchase-orders/${encodeURIComponent(poId)}`, { status })
}

export function adminReceivePurchaseOrder(token: string, poId: string, input: Record<string, unknown>) {
  return adminActionPost(token, `/admin/purchase-orders/${encodeURIComponent(poId)}/receive`, input)
}

export function adminUploadPoDocument(token: string, poId: string, input: Record<string, unknown>) {
  return adminActionPost(token, `/admin/purchase-orders/${encodeURIComponent(poId)}/documents`, input)
}

export function adminRecordExpense(token: string, orderId: string, input: Record<string, unknown>) {
  return adminActionPost(token, `/admin/orders/${encodeURIComponent(orderId)}/expenses`, input)
}

export function adminCreateRefund(token: string, input: Record<string, unknown>) {
  return adminActionPost(token, '/admin/refunds', input)
}

export function adminUpdateRefund(token: string, refundId: string, input: Record<string, unknown>) {
  return adminActionPost(token, `/admin/refunds/${encodeURIComponent(refundId)}`, input)
}

export function adminUpdateShipment(
  token: string,
  orderId: string,
  shipmentId: string,
  input: Record<string, unknown>
) {
  return adminActionPost(
    token,
    `/admin/orders/${encodeURIComponent(orderId)}/shipments/${encodeURIComponent(shipmentId)}`,
    input
  )
}

export async function getAdminExportOps(
  token: string,
  status?: string
): Promise<AdminExportOpsData | null> {
  const qs = new URLSearchParams()
  if (status) qs.set('status', status)
  const res = await fetch(`${backend}/admin/export-ops?${qs}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function adminExportOpsAction(
  token: string,
  orderId: string,
  payload: Record<string, unknown>
): Promise<{ ok: true; data?: any } | { error: string }> {
  const res = await fetch(`${backend}/admin/export-ops/${encodeURIComponent(orderId)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not update the export operation.') }
  return { ok: true, data: body }
}

export async function fetchPoDocument(token: string, poId: string, docId: string): Promise<Response> {
  return fetch(
    `${backend}/admin/purchase-orders/${encodeURIComponent(poId)}/documents/${encodeURIComponent(docId)}`,
    { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' }
  )
}

export type AdminReports = {
  generated_at: string
  models: { marketplace: number; merchant_exporter: number; unassigned: number }
  marketplace: {
    orders: number
    sales_amount: number
    commission_total: number
    tds_total: number
    ledger_net_total: number
    settlement_adjustments: number
    adjusted_net_payable: number
    refunds_processed_total: number
    payouts_by_status: Record<
      string,
      { count: number; gross: number; commission: number; tds: number; net: number }
    >
    ledger: {
      id: string
      order_id: string
      display_id: number | null
      vendor_id: string
      vendor_name: string | null
      sale_amount: number
      commission_amount: number
      tds_amount: number
      net_amount: number
      payout_id: string | null
      status: string
      business_model: string
      currency_code: string
    }[]
    settlement_adjustments_list: {
      id: string
      vendor_id: string
      vendor_name: string | null
      payout_id: string | null
      order_id: string | null
      refund_id: string | null
      amount: number
      reason: string
      created_at: string
    }[]
  }
  merchant_exporter: {
    orders: number
    revenue: number
    supplier_cost: number
    shipping_expense: number
    handling_expense: number
    other_expenses: number
    refunds: number
    adjustments: number
    gross_margin: number
    margin_pct: number
    refunds_processed_total: number
    purchase_orders_by_status: Record<string, number>
    purchase_orders_total: number
    orders_detail: {
      order_id: string
      display_id: number | null
      email: string | null
      currency_code: string
      revenue: number
      supplier_cost: number
      shipping_expense: number
      handling_expense: number
      other_expenses: number
      refunds: number
      adjustments: number
      gross_margin: number
      margin_pct: number
      computed_at: string | null
    }[]
  }
}

export async function getAdminReports(token: string): Promise<AdminReports | null> {
  const res = await fetch(`${backend}/admin/reports`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export type AdminReconciliation = {
  generated_at: string
  ok: boolean
  summary: {
    orders: number
    payment_records: number
    captured_amount: number
    refunds_processed_total: number
    refunds_in_progress: number
    payouts: number
    pending_payouts: number
    ledger_rows: number
    pending_adjustments_count: number
    pending_adjustments_total: number
    issues: number
    errors: number
    warnings: number
    unmatched_webhooks: number
  }
  issues: {
    code: string
    severity: 'error' | 'warning'
    message: string
    order_id: string | null
    display_id: number | null
    payout_id: string | null
    vendor_id: string | null
    vendor_name: string | null
    refund_id: string | null
    expected: number | null
    actual: number | null
  }[]
  pending_adjustments: {
    id: string
    vendor_id: string
    vendor_name: string | null
    payout_id: string | null
    order_id: string | null
    refund_id: string | null
    amount: number
    reason: string
    created_at: string | null
  }[]
  unmatched_webhooks: {
    id: string
    provider: string
    event_id: string
    type: string
    created_at: string | null
  }[]
}

export async function getAdminReconciliation(token: string): Promise<AdminReconciliation | null> {
  const res = await fetch(`${backend}/admin/reconciliation`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export type AdminVendorApplication = {
  id: string
  email: string
  phone: string | null
  legal_name: string | null
  trade_name: string | null
  pan: string | null
  gstin: string | null
  iec: string | null
  status: string
  rejection_reason: string | null
  bank_ready: boolean
  created_at: string
  documents: {
    id: string
    document_type: string
    file_name: string
    file_size: number
    mime_type: string
    status: string
    created_at: string
    has_content: boolean
    signed_download_url: string | null
  }[]
}

export async function getAdminVendorApplications(
  token: string
): Promise<{ applications: AdminVendorApplication[] } | null> {
  const res = await fetch(`${backend}/admin/vendor-applications`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function setAdminVendorKyc(
  token: string,
  vendorId: string,
  input: { status: string; reason?: string }
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/vendors/${encodeURIComponent(vendorId)}/kyc`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not update vendor KYC.') }
  return { ok: true }
}

export async function reviewAdminVendorKycdocument(
  token: string,
  applicationId: string,
  documentId: string,
  status: 'verified' | 'rejected'
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(
    `${backend}/admin/vendor-applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(documentId)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
      cache: 'no-store',
    }
  )
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not review the document.') }
  return { ok: true }
}

export type AdminComplianceProduct = {
  id: string
  title: string
  handle: string
  status: string
  thumbnail: string | null
  vendor: { id: string; company_name: string } | null
  export_compliance: {
    id: string
    is_exportable: boolean
    hs_code: string | null
    origin_country: string | null
    requires_license: boolean
    license_type: string | null
    license_number: string | null
    license_expiry: string | null
    restricted_countries: string[] | null
    verified_by: string | null
    verified_at: string | null
  } | null
  domestic_compliance: { hsn_code: string | null; gst_rate: number | null; is_domestic: boolean } | null
  availability: {
    id: string
    country_code: string
    country_name: string
    is_available: boolean
    restriction_reason: string | null
    lead_days: number | null
    verification_status: string
    verified_by: string | null
    verified_at: string | null
    updated_by: string | null
  }[]
  pending_countries: number
  documents: {
    id: string
    kind: string
    file_name: string
    mime_type: string
    size_bytes: number
    uploaded_by: string | null
    created_at: string
    has_content: boolean
    signed_download_url: string | null
  }[]
}

export type AdminComplianceData = {
  products: AdminComplianceProduct[]
  countries: { code: string; name: string }[]
}

export async function getAdminCompliance(token: string): Promise<AdminComplianceData | null> {
  const res = await fetch(`${backend}/admin/compliance`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function saveAdminCompliance(
  token: string,
  payload: Record<string, unknown>
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/compliance`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save compliance.') }
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Phase 8: reviews + support tickets
// ---------------------------------------------------------------------------

export type AdminReview = {
  id: string
  product_id: string
  product_title: string
  vendor_id: string | null
  order_id: string
  order_line_item_id: string | null
  customer_id: string
  customer_email: string
  rating: number
  title: string | null
  body: string
  status: string
  moderated_by: string | null
  moderated_at: string | null
  moderation_note: string | null
  created_at: string
}

export async function getAdminReviews(
  token: string,
  status?: string
): Promise<{ reviews: AdminReview[]; counts: Record<string, number> } | null> {
  const url = new URL(`${backend}/admin/reviews`)
  if (status) url.searchParams.set('status', status)
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function moderateReview(
  token: string,
  id: string,
  status: 'published' | 'rejected',
  note?: string
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/reviews/${encodeURIComponent(id)}/moderate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ status, note: note ?? '' }),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Moderation failed.') }
  return { ok: true }
}

export type AdminTicket = {
  id: string
  number: string
  subject: string
  status: string
  requester_type: string
  requester_id: string
  requester_email: string
  order_id: string | null
  assigned_to: string | null
  last_message_at: string | null
  created_at: string
}

export type AdminTicketMessage = {
  id: string
  ticket_id: string
  sender_type: string
  sender_id: string | null
  sender_email: string
  body: string
  created_at: string
}

export async function getAdminTickets(
  token: string,
  status?: string
): Promise<{ tickets: AdminTicket[]; count: number } | null> {
  const url = new URL(`${backend}/admin/tickets`)
  if (status) url.searchParams.set('status', status)
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getAdminTicket(
  token: string,
  id: string
): Promise<{ ticket: AdminTicket; messages: AdminTicketMessage[] } | null> {
  const res = await fetch(`${backend}/admin/tickets/${encodeURIComponent(id)}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function replyAdminTicket(
  token: string,
  id: string,
  body: string
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/tickets/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ body }),
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(json.message ?? 'Reply failed.') }
  return { ok: true }
}

export async function setAdminTicketStatus(
  token: string,
  id: string,
  status: 'open' | 'closed'
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/admin/tickets/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(json.message ?? 'Status update failed.') }
  return { ok: true }
}
