const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

export type VendorProductDocument = {
  id: string
  kind: string
  file_name: string
  mime_type: string
  size_bytes: number
  created_at: string
}

export type VendorProduct = {
  id: string
  title: string
  handle: string
  status: string
  thumbnail: string | null
  moderation_note: string | null
  price_inr: number
  price_usd: number
  documents: VendorProductDocument[]
}

export type VendorShipment = {
  id: string
  carrier: string
  tracking_number: string
  tracking_url: string | null
  status: string
  responsibility: string
  shipped_at: string | null
  delivered_at: string | null
  items: { order_line_item_id: string; title: string; quantity: number }[]
  events: {
    id: string
    status: string
    location: string | null
    note: string | null
    source: string
    created_at: string
  }[]
  exceptions?: {
    id: string
    kind: string
    status: string
    note: string
    resolution: string | null
    created_at: string
    resolved_at: string | null
  }[]
}

export type VendorOrder = {
  id: string
  display_id: number
  status: string
  created_at: string
  currency_code: string
  total: number
  acceptance: {
    status: string
    accepted_at: string | null
    rejected_reason: string | null
  } | null
  items: { id: string; title: string; quantity: number; total: number; remaining_quantity: number }[]
  shipments: VendorShipment[]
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

export type NewVendorProduct = {
  title: string
  description: string
  story?: string
  category: string
  origin: string
  hs_code: string
  gst_rate: number
  price_inr: number
  price_usd: number
  stock: number
  thumbnail?: string
  unit_code?: string
  moq?: number
  max_qty_per_order?: number | null
  weight_grams?: number | null
  length_mm?: number | null
  width_mm?: number | null
  height_mm?: number | null
  packaging_type?: string
  packaging_notes?: string
  rfq_only?: boolean
  rfq_required_above?: number | null
  negotiated_pricing_allowed?: boolean
  countries_available?: string[]
  price_tiers?: {
    kind: 'tier' | 'wholesale'
    buyer_type: 'all' | 'business'
    min_qty: number
    max_qty: number | null
    unit_price: number
    currency_code: string
    valid_from: string | null
    valid_until: string | null
  }[]
}

export type VendorCatalogue = {
  countries: { code: string; name: string; currency_code: string; min_days: number | null; max_days: number | null }[]
  units: { code: string; name: string; symbol: string | null }[]
  categories: { id: string; name: string; slug: string }[]
}

export async function getVendorCatalogue(token: string): Promise<VendorCatalogue | null> {
  const res = await fetch(`${backend}/vendor/catalogue`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export type VendorPriceRule = {
  id: string
  product_id: string
  product_title: string | null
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
}

export async function getVendorPriceRules(
  token: string
): Promise<{
  rules: VendorPriceRule[]
  products: { id: string; title: string; prices: { currency: string; amount: number }[] }[]
  vendor_policy: { can_offer_tiers: boolean; tier_max_count: number | null } | null
} | null> {
  const res = await fetch(`${backend}/vendor/price-rules`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function createVendorPriceRule(
  token: string,
  input: Record<string, unknown>
): Promise<{ rule: VendorPriceRule } | { error: string }> {
  const res = await fetch(`${backend}/vendor/price-rules`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not add the price tier.') }
  return { rule: body.rule }
}

export async function createVendorProduct(
  token: string,
  input: NewVendorProduct
): Promise<{ product: { id: string; title: string; handle: string } } | { error: string }> {
  const res = await fetch(`${backend}/vendor/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not create the product.') }
  return { product: body.product }
}

export async function uploadVendorFile(
  token: string,
  input: { filename: string; mimeType: string; content: string }
): Promise<{ file: { id: string; url: string } } | { error: string }> {
  const res = await fetch(`${backend}/vendor/uploads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not upload the image.') }
  return { file: body.file }
}

export async function shipVendorOrder(
  token: string,
  orderId: string,
  input: {
    carrier: string
    tracking_number: string
    tracking_url?: string
    status?: 'shipped' | 'delivered'
    shipment_id?: string
    items?: { order_line_item_id: string; quantity: number }[]
    event?: { status: string; location?: string; note?: string }
  }
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/vendor/orders/${encodeURIComponent(orderId)}/shipment`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not save the shipment.') }
  return { ok: true }
}

export type VendorRfqSummary = {
  id: string
  number: string
  status: string
  created_at: string
  destination_country: string
  destination_city: string | null
  target_currency: string
  incoterms: string | null
  contact_email: string
  company_name: string | null
  notes: string | null
  converted_order_id: string | null
  items: {
    id: string
    product_id: string
    variant_id: string | null
    title: string
    quantity: number
    unit_code: string
    retail_price: number
  }[]
  latest_quotation: {
    id: string
    version: number
    status: string
    total_inr: number | string
    valid_until: string
  } | null
}

export type VendorQuotation = {
  id: string
  rfq_id: string
  version: number
  status: string
  total_inr: number | string
  subtotal_inr: number | string
  shipping_inr: number | string
  handling_inr: number | string
  duty_inr: number | string
  tax_inr: number | string
  incoterms: string | null
  delivery_min_days: number | null
  delivery_max_days: number | null
  delivery_text: string | null
  valid_until: string
  notes: string | null
  terms: string | null
  expired: boolean
  created_at: string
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

export type VendorRfqDetail = {
  rfq: {
    id: string
    number: string
    status: string
    created_at: string
    contact_email: string
    contact_name: string | null
    company_name: string | null
    contact_phone: string | null
    destination_country: string
    destination_city: string | null
    destination_postal_code: string | null
    shipping_address: Record<string, string | null> | null
    incoterms: string | null
    target_currency: string
    fx_rate_to_inr: number
    notes: string | null
    converted_order_id: string | null
    converted_order_display_id: number | null
  }
  items: (VendorRfqSummary['items'][number] & { notes?: string | null })[]
  quotations: VendorQuotation[]
  events: {
    id: string
    quotation_id: string | null
    event: string
    actor_type: string
    actor_email: string | null
    note: string | null
    created_at: string
  }[]
  attachments: { id: string; file_name: string; mime_type: string; byte_size: number; created_at: string }[]
}

export async function getVendorRfqs(
  token: string
): Promise<{ rfqs: VendorRfqSummary[] } | null> {
  const res = await fetch(`${backend}/vendor/rfqs`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function getVendorRfq(token: string, id: string): Promise<VendorRfqDetail | null> {
  const res = await fetch(`${backend}/vendor/rfqs/${encodeURIComponent(id)}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

export async function createVendorQuotation(
  token: string,
  rfqId: string,
  input: Record<string, unknown>
): Promise<{ quotation: { id: string; version: number } } | { error: string }> {
  const res = await fetch(`${backend}/vendor/rfqs/${encodeURIComponent(rfqId)}/quotations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not send the quotation.') }
  return { quotation: body.quotation }
}

export async function respondVendorAcceptance(
  token: string,
  orderId: string,
  status: 'accepted' | 'rejected',
  reason?: string
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/vendor/orders/${encodeURIComponent(orderId)}/acceptance`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ status, reason }),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not update the order acceptance.') }
  return { ok: true }
}

export async function uploadVendorProductDocument(
  token: string,
  productId: string,
  input: { file_name: string; mime_type: string; content_base64: string; kind?: string }
): Promise<{ document: VendorProductDocument } | { error: string }> {
  const res = await fetch(
    `${backend}/vendor/products/${encodeURIComponent(productId)}/documents`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
      cache: 'no-store',
    }
  )
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not upload the document.') }
  return { document: body.document }
}

export async function fetchVendorProductDocument(
  token: string,
  productId: string,
  docId: string
): Promise<Response> {
  return fetch(
    `${backend}/vendor/products/${encodeURIComponent(productId)}/documents/${encodeURIComponent(docId)}`,
    { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' }
  )
}

// ---------------------------------------------------------------------------
// Phase 8: vendor support tickets
// ---------------------------------------------------------------------------

export type VendorTicket = {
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

export type VendorTicketMessage = {
  id: string
  ticket_id: string
  sender_type: string
  sender_id: string | null
  sender_email: string
  body: string
  created_at: string
}

export async function fetchVendorTickets(
  token: string,
  status?: string
): Promise<{ tickets: VendorTicket[] } | { error: string }> {
  const url = new URL(`${backend}/vendor/tickets`)
  if (status) url.searchParams.set('status', status)
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not load tickets.') }
  return { tickets: body.tickets ?? [] }
}

export async function fetchVendorTicket(
  token: string,
  id: string
): Promise<{ ticket: VendorTicket; messages: VendorTicketMessage[] } | { error: string }> {
  const res = await fetch(`${backend}/vendor/tickets/${encodeURIComponent(id)}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Ticket not found.') }
  return { ticket: body.ticket, messages: body.messages ?? [] }
}

export async function createVendorTicket(
  token: string,
  input: { subject: string; body: string; order_id?: string | null }
): Promise<{ ticket: VendorTicket } | { error: string }> {
  const res = await fetch(`${backend}/vendor/tickets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not create ticket.') }
  return { ticket: body.ticket }
}

export async function replyVendorTicket(
  token: string,
  id: string,
  body: string
): Promise<{ ok: true } | { error: string }> {
  const res = await fetch(`${backend}/vendor/tickets/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ body }),
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(json.message ?? 'Reply failed.') }
  return { ok: true }
}


// ---------------------------------------------------------------------------
// Phase 8: vendor notifications centre
// ---------------------------------------------------------------------------

export type VendorNotification = {
  id: string
  template: string
  subject: string
  status: string
  sent_at: string | null
  error: string | null
  created_at: string
}

export async function fetchVendorNotifications(
  token: string
): Promise<{ notifications: VendorNotification[] } | { error: string }> {
  const res = await fetch(`${backend}/vendor/notifications`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) return { error: String(body.message ?? 'Could not load notifications.') }
  return { notifications: body.notifications ?? [] }
}
