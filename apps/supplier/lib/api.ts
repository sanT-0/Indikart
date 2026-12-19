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

export type SupplierPurchaseOrder = {
  id: string
  number: string
  order_id: string
  status: string
  currency_code: string
  subtotal: number
  shipping_cost: number
  tax_total: number
  total: number
  expected_delivery_date: string | null
  payment_terms: string | null
  notes: string | null
  confirmed_at: string | null
  dispatched_at: string | null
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
}

export async function getSupplierPurchaseOrders(
  token: string
): Promise<{ purchase_orders: SupplierPurchaseOrder[] } | null> {
  const res = await fetch(`${backend}/supplier/purchase-orders`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function updateSupplierPurchaseOrder(
  token: string,
  poId: string,
  status: string,
  note?: string
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/supplier/purchase-orders/${encodeURIComponent(poId)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ status, note }),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not update the purchase order.') }
  return { ok: true }
}

export async function uploadSupplierPoDocument(
  token: string,
  poId: string,
  input: { kind: string; original_name: string; mime_type: string; content_base64: string }
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(
    `${backend}/supplier/purchase-orders/${encodeURIComponent(poId)}/documents`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
      cache: 'no-store',
    }
  )
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not upload the document.') }
  return { ok: true }
}

export async function fetchSupplierPoDocument(
  token: string,
  poId: string,
  docId: string
): Promise<Response> {
  return fetch(
    `${backend}/supplier/purchase-orders/${encodeURIComponent(poId)}/documents/${encodeURIComponent(docId)}`,
    { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' }
  )
}


export type SupplierNotification = {
  id: string
  template: string
  subject: string
  status: string
  sent_at: string | null
  error: string | null
  created_at: string
}

export async function fetchSupplierNotifications(
  token: string
): Promise<{ notifications: SupplierNotification[] } | { error: string }> {
  const res = await fetch(`${backend}/supplier/notifications`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not load notifications.') }
  return { notifications: body.notifications ?? [] }
}
