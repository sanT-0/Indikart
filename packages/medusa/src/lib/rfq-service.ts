// Phase 4 shared RFQ/quotation helpers: numbering, outbox notifications,
// revision/versioning, expiry and accepted-quote → order conversion.
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createOrderWorkflow } from "@medusajs/medusa/core-flows"
import { convertBreakdown, convertFromInr } from "./order-pricing.ts"
import {
  canAcceptQuote,
  canTransitionOverride,
  isValidOverrideStatus,
  parseRfqSequence,
  formatRfqNumber,
  rfqStatusForQuote,
  validateQuotationInput,
} from "./rfq-rules.ts"
import { captureOrderSnapshots } from "./order-snapshots"

export const num = (v: unknown): number => {
  if (typeof v === "number") return v
  if (v && typeof v === "object" && "value" in (v as any)) return Number((v as any).value)
  return Number(v ?? 0)
}

export type RfqActor = {
  type: "customer" | "vendor" | "admin" | "system"
  id?: string | null
  email?: string | null
  role?: string | null
}

export function cleanText(value: unknown, max = 2000): string {
  if (typeof value !== "string") return ""
  return value.trim().slice(0, max)
}

export async function nextRfqNumber(scope: any, now: Date = new Date()): Promise<string> {
  const rfqService = scope.resolve("rfq") as any
  const rows = await rfqService.listRfqs({}, { take: 5000 })
  const numbers = (rows as any[]).map((row) => String(row.number ?? ""))
  return formatRfqNumber(parseRfqSequence(numbers, now.getUTCFullYear()), now.getUTCFullYear())
}

// Two simultaneous submissions can pick the same sequence; retry the loser on
// the unique-number constraint instead of returning a 500.
export async function createRfqWithNumber(scope: any, data: Record<string, any>): Promise<any> {
  const rfqService = scope.resolve("rfq") as any
  for (let attempt = 0; attempt < 5; attempt++) {
    const number = await nextRfqNumber(scope)
    try {
      return await rfqService.createRfqs({ ...data, number })
    } catch (error: any) {
      const code = String(error?.code ?? error?.cause?.code ?? "")
      const message = String(error?.message ?? "")
      if (code === "23505" || /duplicate key/i.test(message)) continue
      throw error
    }
  }
  throw new Error("Could not allocate an RFQ number.")
}

export async function addEvent(
  scope: any,
  input: {
    rfq_id: string
    quotation_id?: string | null
    event: string
    actor?: RfqActor
    note?: string | null
    data?: Record<string, unknown> | null
  }
): Promise<void> {
  const rfqService = scope.resolve("rfq") as any
  await rfqService.createQuotationEvents({
    rfq_id: input.rfq_id,
    quotation_id: input.quotation_id ?? null,
    event: input.event,
    actor_type: input.actor?.type ?? "system",
    actor_id: input.actor?.id ?? null,
    actor_email: input.actor?.email ?? null,
    note: input.note ?? null,
    data: input.data ?? null,
  })
}

export async function queueNotification(
  scope: any,
  input: {
    template: string
    recipient_type: string
    recipient_id?: string | null
    recipient_email: string
    subject: string
    payload?: Record<string, unknown> | null
    entity_type?: string | null
    entity_id?: string | null
  }
): Promise<void> {
  const email = cleanText(input.recipient_email, 320)?.toLowerCase()
  if (!email || !email.includes("@")) return
  const rfqService = scope.resolve("rfq") as any
  await rfqService.createNotificationOutboxes({
    channel: "email",
    template: input.template,
    recipient_type: input.recipient_type,
    recipient_id: input.recipient_id ?? null,
    recipient_email: email,
    subject: input.subject,
    payload: input.payload ?? null,
    status: "queued",
    entity_type: input.entity_type ?? "rfq",
    entity_id: input.entity_id ?? null,
  })
}

export async function writeActorAudit(
  scope: any,
  actor: RfqActor,
  entry: {
    action: string
    entity: string
    entity_id?: string | null
    details?: Record<string, unknown> | null
  }
): Promise<void> {
  try {
    const audit = scope.resolve("admin_audit") as any
    await audit.createAdminAuditLogs({
      actor_type: actor.type,
      actor_id: actor.id ?? "system",
      actor_email: actor.email ?? actor.type,
      role: actor.role ?? actor.type,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entity_id ?? null,
      details: entry.details ?? null,
    })
  } catch {
    // Audit failures must never block the business action.
  }
}

async function loadVendorNameMap(scope: any, vendorIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  const ids = Array.from(new Set(vendorIds.filter(Boolean)))
  if (!ids.length) return map
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "vendor",
    fields: ["id", "company_name"],
    filters: { id: { $in: ids } },
  })
  for (const v of data as any[]) map.set(v.id, v.company_name)
  return map
}

export async function loadRfqDetail(scope: any, rfqId: string): Promise<any | null> {
  const rfqService = scope.resolve("rfq") as any
  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(rfqId)
  } catch {
    return null
  }
  if (!rfq) return null

  const [items, quotations, events, attachments] = await Promise.all([
    rfqService.listRfqItems({ rfq_id: rfq.id }),
    rfqService.listQuotations({ rfq_id: rfq.id }, { order: { version: "ASC" } }),
    rfqService.listQuotationEvents({ rfq_id: rfq.id }, { order: { created_at: "ASC" } }),
    rfqService.listRfqAttachments({ rfq_id: rfq.id }),
  ])

  const quoteIds = (quotations as any[]).map((q) => q.id)
  const quoteItems: any[] = quoteIds.length
    ? await rfqService.listQuotationItems({ quotation_id: { $in: quoteIds } })
    : []
  const quoteItemMap = new Map<string, any[]>()
  for (const item of quoteItems) {
    const bucket = quoteItemMap.get(item.quotation_id) ?? []
    bucket.push(item)
    quoteItemMap.set(item.quotation_id, bucket)
  }

  const vendorNames = await loadVendorNameMap(scope, [
    rfq.assigned_vendor_id,
    ...(items as any[]).map((i) => i.vendor_id),
    ...(quotations as any[]).map((q) => q.vendor_id),
  ])

  let convertedOrderDisplayId: number | null = null
  if (rfq.converted_order_id) {
    try {
      const orderService = scope.resolve("order") as any
      const order = await orderService.retrieveOrder(rfq.converted_order_id)
      convertedOrderDisplayId = order?.display_id ?? null
    } catch {
      convertedOrderDisplayId = null
    }
  }

  const now = new Date()
  return {
    rfq: {
      ...rfq,
      shipping_address: rfq.shipping_address ?? null,
      assigned_vendor_name: rfq.assigned_vendor_id
        ? vendorNames.get(rfq.assigned_vendor_id) ?? null
        : null,
      converted_order_display_id: convertedOrderDisplayId,
    },
    items: (items as any[]).map((item) => ({
      ...item,
      vendor_name: item.vendor_id ? vendorNames.get(item.vendor_id) ?? null : null,
    })),
    quotations: (quotations as any[]).map((q) => ({
      ...q,
      vendor_name: q.vendor_id ? vendorNames.get(q.vendor_id) ?? null : null,
      expired: q.status === "submitted" && new Date(q.valid_until).getTime() < now.getTime(),
      items: quoteItemMap.get(q.id) ?? [],
    })),
    events: events as any[],
    attachments: (attachments as any[]).map((a) => ({
      id: a.id,
      file_name: a.file_name,
      mime_type: a.mime_type,
      byte_size: a.byte_size,
      created_at: a.created_at,
    })),
  }
}

export type QuotationInputBody = {
  items: { rfq_item_id?: string; unit_price?: number; lead_time_days?: number | null; notes?: string | null }[]
  shipping_inr?: number
  handling_inr?: number
  duty_inr?: number
  tax_inr?: number
  valid_until?: string
  incoterms?: string
  delivery_min_days?: number | null
  delivery_max_days?: number | null
  delivery_text?: string | null
  notes?: string | null
  terms?: string | null
}

export async function createQuotationVersion(
  scope: any,
  input: {
    rfqId: string
    body: QuotationInputBody
    actor: RfqActor
    vendorId: string | null
  }
): Promise<{ ok: true; quotation: any } | { ok: false; status: number; error: string }> {
  const rfqService = scope.resolve("rfq") as any
  const pricing = scope.resolve("pricing_extension") as any
  const { rfqId, body, actor } = input

  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(rfqId)
  } catch {
    return { ok: false, status: 404, error: "RFQ not found." }
  }
  if (!rfq) return { ok: false, status: 404, error: "RFQ not found." }
  if (["accepted", "converted", "rejected", "expired", "cancelled"].includes(rfq.status)) {
    return { ok: false, status: 409, error: `RFQ is ${rfq.status} and cannot be quoted.` }
  }

  const rfqItems = (await rfqService.listRfqItems({ rfq_id: rfq.id })) as any[]
  const vendorId = input.vendorId ?? rfq.assigned_vendor_id ?? rfqItems[0]?.vendor_id ?? null

  if (actor.type === "vendor") {
    if (!actor.id) return { ok: false, status: 401, error: "Vendor not authenticated." }
    const ownItems = rfqItems.filter((item) => item.vendor_id === actor.id)
    if (!ownItems.length) {
      return { ok: false, status: 404, error: "RFQ does not include your products." }
    }
    const policy = (
      await pricing.listVendorPricingPolicies({ vendor_id: actor.id })
    )?.[0]
    if (policy && policy.can_offer_rfq === false) {
      return { ok: false, status: 403, error: "Your pricing policy does not allow quotation offers." }
    }
  }

  const requested = Array.isArray(body.items) ? body.items : []
  if (!requested.length) {
    return { ok: false, status: 400, error: "Provide prices for at least one RFQ item." }
  }

  const allowedItems =
    actor.type === "vendor"
      ? rfqItems.filter((item) => item.vendor_id === actor.id)
      : rfqItems
  const allowedById = new Map(allowedItems.map((item) => [item.id, item]))
  const seen = new Set<string>()
  const resolvedItems: { rfqItem: any; unit_price: number; lead_time_days: number | null; notes: string | null }[] = []
  for (const row of requested) {
    const id = cleanText(row.rfq_item_id, 100)
    const rfqItem = allowedById.get(id)
    if (!rfqItem) {
      return { ok: false, status: 400, error: "Quotation contains an item that is not on this RFQ." }
    }
    if (seen.has(id)) continue
    seen.add(id)
    const unitPrice = Number(row.unit_price)
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { ok: false, status: 400, error: `Enter a unit price for ${rfqItem.title}.` }
    }
    resolvedItems.push({
      rfqItem,
      unit_price: Math.round(unitPrice),
      lead_time_days:
        row.lead_time_days != null && Number.isFinite(Number(row.lead_time_days))
          ? Math.max(0, Math.round(Number(row.lead_time_days)))
          : null,
      notes: cleanText(row.notes, 500) || null,
    })
  }
  if (actor.type === "vendor" && resolvedItems.length !== allowedItems.length) {
    return { ok: false, status: 400, error: "Quote all RFQ items assigned to your products." }
  }

  const existing = (await rfqService.listQuotations({ rfq_id: rfq.id })) as any[]
  const nextVersion = existing.reduce((max, q) => Math.max(max, Number(q.version) || 0), 0) + 1

  if (actor.type === "vendor" && nextVersion > 1 && actor.id) {
    const policy = (
      await pricing.listVendorPricingPolicies({ vendor_id: actor.id })
    )?.[0]
    if (policy && policy.can_negotiate === false) {
      return { ok: false, status: 403, error: "Your pricing policy does not allow revised quotations." }
    }
  }

  const validation = validateQuotationInput({
    items: resolvedItems.map((row) => ({
      title: row.rfqItem.title,
      quantity: Number(row.rfqItem.quantity),
      unit_price: row.unit_price,
    })),
    shipping_inr: body.shipping_inr,
    handling_inr: body.handling_inr,
    duty_inr: body.duty_inr,
    tax_inr: body.tax_inr,
    valid_until: body.valid_until,
    delivery_min_days: body.delivery_min_days,
    delivery_max_days: body.delivery_max_days,
  })
  if (!validation.ok) return { ok: false, status: 400, error: validation.error }
  const totals = validation.totals

  const incoterms = cleanText(body.incoterms ?? rfq.incoterms, 40) || null
  if (incoterms && !/^[A-Za-z]{3}$/.test(incoterms)) {
    return { ok: false, status: 400, error: "Incoterms must be a 3-letter code such as DDP or FOB." }
  }

  const activeQuotes = existing.filter(
    (q) =>
      q.status === "submitted" &&
      ((vendorId && q.vendor_id === vendorId) || (!vendorId && !q.vendor_id))
  )
  for (const quote of activeQuotes) {
    await rfqService.updateQuotations({ id: quote.id, status: "superseded" })
  }

  const displayCurrency = String(rfq.target_currency ?? "INR").toUpperCase()
  const fxRate = Number(rfq.fx_rate_to_inr) || 1
  const quotation = await rfqService.createQuotations({
    rfq_id: rfq.id,
    vendor_id: vendorId,
    version: nextVersion,
    status: "submitted",
    created_by_type: actor.type === "admin" ? "admin" : "vendor",
    created_by_id: actor.id ?? null,
    created_by_email: actor.email ?? null,
    currency_code: "inr",
    display_currency: displayCurrency,
    fx_rate_to_inr: fxRate,
    subtotal_inr: totals.subtotal_inr,
    shipping_inr: totals.shipping_inr,
    handling_inr: totals.handling_inr,
    duty_inr: totals.duty_inr,
    tax_inr: totals.tax_inr,
    total_inr: totals.total_inr,
    incoterms: incoterms ? incoterms.toUpperCase() : null,
    delivery_min_days: body.delivery_min_days ?? null,
    delivery_max_days: body.delivery_max_days ?? null,
    delivery_text: cleanText(body.delivery_text, 300) || null,
    valid_until: new Date(body.valid_until as string),
    notes: cleanText(body.notes, 2000) || null,
    terms: cleanText(body.terms, 4000) || null,
  })

  await rfqService.createQuotationItems(
    resolvedItems.map((row) => ({
      quotation_id: quotation.id,
      rfq_id: rfq.id,
      rfq_item_id: row.rfqItem.id,
      product_id: row.rfqItem.product_id,
      variant_id: row.rfqItem.variant_id,
      title: row.rfqItem.title,
      quantity: Number(row.rfqItem.quantity),
      unit_price: row.unit_price,
      line_total: row.unit_price * Number(row.rfqItem.quantity),
      lead_time_days: row.lead_time_days,
      notes: row.notes,
    }))
  )

  const nextStatus = rfqStatusForQuote(nextVersion)
  await rfqService.updateRfqs({
    id: rfq.id,
    status: nextStatus,
    ...(vendorId && !rfq.assigned_vendor_id ? { assigned_vendor_id: vendorId } : {}),
  })

  await addEvent(scope, {
    rfq_id: rfq.id,
    quotation_id: quotation.id,
    event: nextVersion > 1 ? "quote_revised" : "quote_created",
    actor,
    note: cleanText(body.notes, 500) || null,
    data: { version: nextVersion, total_inr: totals.total_inr, vendor_id: vendorId },
  })

  const money = (minor: number) =>
    `${displayCurrency} ${(convertFromInr(minor, fxRate) / 100).toFixed(2)}`
  await queueNotification(scope, {
    template: "rfq.quotation_ready",
    recipient_type: "buyer",
    recipient_id: rfq.customer_id ?? null,
    recipient_email: rfq.contact_email,
    subject: `Quotation v${nextVersion} ready for ${rfq.number}`,
    payload: {
      rfq_id: rfq.id,
      rfq_number: rfq.number,
      quotation_id: quotation.id,
      version: nextVersion,
      total_inr: totals.total_inr,
      display_total: money(totals.total_inr),
      valid_until: quotation.valid_until,
    },
    entity_id: rfq.id,
  })

  await queueNotification(scope, {
    template: "rfq.ops_quotation_submitted",
    recipient_type: "admin",
    recipient_email: process.env.RFQ_ADMIN_EMAIL || process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
    subject: `Quotation v${nextVersion} submitted for ${rfq.number}`,
    payload: {
      rfq_id: rfq.id,
      rfq_number: rfq.number,
      quotation_id: quotation.id,
      version: nextVersion,
      total_inr: totals.total_inr,
      vendor_id: vendorId,
      on_behalf: actor.type === "admin",
    },
    entity_id: rfq.id,
  })

  return { ok: true, quotation }
}

export async function expireOverdueQuotations(
  scope: any,
  now: Date = new Date()
): Promise<{ expired_quotations: number; expired_rfqs: number }> {
  const rfqService = scope.resolve("rfq") as any
  const quotes = (await rfqService.listQuotations({ status: "submitted" })) as any[]
  let expiredQuotes = 0
  const touchedRfqs = new Set<string>()

  for (const quote of quotes) {
    if (new Date(quote.valid_until).getTime() >= now.getTime()) continue
    await rfqService.updateQuotations({ id: quote.id, status: "expired" })
    touchedRfqs.add(quote.rfq_id)
    expiredQuotes++
    await addEvent(scope, {
      rfq_id: quote.rfq_id,
      quotation_id: quote.id,
      event: "quote_expired",
      actor: { type: "system" },
      data: { version: quote.version },
    })
  }

  let expiredRfqs = 0
  for (const rfqId of touchedRfqs) {
    let rfq: any
    try {
      rfq = await rfqService.retrieveRfq(rfqId)
    } catch {
      continue
    }
    if (!rfq || !["submitted", "in_review", "quoted", "negotiating"].includes(rfq.status)) continue
    const all = (await rfqService.listQuotations({ rfq_id: rfqId })) as any[]
    if (!all.length) continue
    if (all.some((q) => q.status === "submitted")) continue
    if (!all.some((q) => q.status === "expired")) continue
    await rfqService.updateRfqs({ id: rfqId, status: "expired" })
    expiredRfqs++
    await addEvent(scope, {
      rfq_id: rfqId,
      event: "rfq_expired",
      actor: { type: "system" },
      note: "All quotations expired.",
    })
    await queueNotification(scope, {
      template: "rfq.expired",
      recipient_type: "buyer",
      recipient_id: rfq.customer_id ?? null,
      recipient_email: rfq.contact_email,
      subject: `${rfq.number} has expired`,
      payload: { rfq_id: rfqId, rfq_number: rfq.number },
      entity_id: rfqId,
    })
  }

  return { expired_quotations: expiredQuotes, expired_rfqs: expiredRfqs }
}

export async function rejectQuotation(
  scope: any,
  input: { rfqId: string; quotationId: string; reason?: string | null; customerId: string }
): Promise<{ ok: true; quotation: any } | { ok: false; status: number; error: string }> {
  const rfqService = scope.resolve("rfq") as any
  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(input.rfqId)
  } catch {
    return { ok: false, status: 404, error: "RFQ not found." }
  }
  if (!rfq || rfq.customer_id !== input.customerId) {
    return { ok: false, status: 404, error: "RFQ not found." }
  }
  let quote: any
  try {
    quote = await rfqService.retrieveQuotation(input.quotationId)
  } catch {
    return { ok: false, status: 404, error: "Quotation not found." }
  }
  if (!quote || quote.rfq_id !== rfq.id) {
    return { ok: false, status: 404, error: "Quotation not found." }
  }
  if (quote.status !== "submitted") {
    return { ok: false, status: 409, error: "This quotation is no longer active." }
  }
  const reason = cleanText(input.reason, 1000) || null
  const updated = await rfqService.updateQuotations({
    id: quote.id,
    status: "rejected",
    rejected_at: new Date(),
    rejection_reason: reason,
  })
  if (!["accepted", "converted", "cancelled", "expired"].includes(rfq.status)) {
    await rfqService.updateRfqs({ id: rfq.id, status: "negotiating" })
  }
  const actor: RfqActor = { type: "customer", id: input.customerId, email: rfq.contact_email }
  await addEvent(scope, {
    rfq_id: rfq.id,
    quotation_id: quote.id,
    event: "quote_rejected",
    actor,
    note: reason,
    data: { version: quote.version },
  })
  if (quote.vendor_id) {
    const query = scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: vendors } = await query.graph({
      entity: "vendor",
      fields: ["id", "company_name", "metadata"],
      filters: { id: quote.vendor_id },
    })
    const loginEmail = (vendors as any[])[0]?.metadata?.login_email
    if (loginEmail) {
      await queueNotification(scope, {
        template: "rfq.quotation_rejected",
        recipient_type: "vendor",
        recipient_id: quote.vendor_id,
        recipient_email: loginEmail,
        subject: `Quotation v${quote.version} declined for ${rfq.number}`,
        payload: { rfq_id: rfq.id, rfq_number: rfq.number, quotation_id: quote.id, reason },
        entity_id: rfq.id,
      })
    }
  }
  return { ok: true, quotation: updated }
}

export async function acceptQuotationToOrder(
  scope: any,
  container: any,
  input: { rfqId: string; quotationId: string; customerId: string }
): Promise<{ ok: true; order: any } | { ok: false; status: number; error: string }> {
  const rfqService = scope.resolve("rfq") as any
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const now = new Date()

  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(input.rfqId)
  } catch {
    return { ok: false, status: 404, error: "RFQ not found." }
  }
  if (!rfq || rfq.customer_id !== input.customerId) {
    return { ok: false, status: 404, error: "RFQ not found." }
  }
  if (rfq.converted_order_id) {
    return { ok: false, status: 409, error: "This RFQ has already been converted to an order." }
  }
  let quote: any
  try {
    quote = await rfqService.retrieveQuotation(input.quotationId)
  } catch {
    return { ok: false, status: 404, error: "Quotation not found." }
  }
  if (!quote || quote.rfq_id !== rfq.id) {
    return { ok: false, status: 404, error: "Quotation not found." }
  }
  const check = canAcceptQuote(quote, now)
  if (!check.ok) {
    if (quote.status === "submitted" && new Date(quote.valid_until).getTime() < now.getTime()) {
      await rfqService.updateQuotations({ id: quote.id, status: "expired" })
      await addEvent(scope, {
        rfq_id: rfq.id,
        quotation_id: quote.id,
        event: "quote_expired",
        actor: { type: "system" },
        data: { version: quote.version },
      })
    }
    return { ok: false, status: 409, error: check.reason ?? "This quotation cannot be accepted." }
  }

  const quoteItems = (await rfqService.listQuotationItems({ quotation_id: quote.id })) as any[]
  if (!quoteItems.length) {
    return { ok: false, status: 409, error: "Quotation has no items." }
  }

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "currency_code"],
  })
  const region = (regions as any[]).find((r) => String(r.currency_code).toLowerCase() === "inr") ?? (regions as any[])[0]
  if (!region) {
    return { ok: false, status: 500, error: "Store region is not configured." }
  }

  const addr = (rfq.shipping_address ?? {}) as Record<string, string | null>
  const countryCode = String(
    addr.country_code ?? rfq.destination_country ?? "IN"
  ).toLowerCase()
  const contactName = String(rfq.contact_name ?? "").trim()
  const [firstName, ...rest] = contactName ? contactName.split(/\s+/) : ["Buyer"]
  const shippingAddress = {
    first_name: firstName || "Buyer",
    last_name: rest.join(" ") || null,
    company: rfq.company_name ?? null,
    address_1: addr.address_1 ?? rfq.company_name ?? "Quotation delivery address on file",
    address_2: addr.address_2 ?? null,
    city: addr.city ?? rfq.destination_city ?? null,
    province: addr.province ?? null,
    postal_code: addr.postal_code ?? rfq.destination_postal_code ?? null,
    country_code: countryCode,
    phone: rfq.contact_phone ?? null,
  }

  const subtotal = Math.round(num(quote.subtotal_inr))
  const shipping = Math.round(num(quote.shipping_inr))
  const handling = Math.round(num(quote.handling_inr))
  const duty = Math.round(num(quote.duty_inr))
  const tax = Math.round(num(quote.tax_inr))
  const landed = shipping + handling + duty + tax
  const total = Math.round(num(quote.total_inr))
  const displayCurrency = String(quote.display_currency ?? rfq.target_currency ?? "INR").toUpperCase()
  const fxRate = Number(quote.fx_rate_to_inr) || 1
  const rateCapturedAt = new Date(quote.created_at ?? now).toISOString()

  const baseBreakdown = {
    product_total: subtotal,
    shipping_total: shipping,
    handling_total: handling,
    tax_total: tax,
    duty_estimate: duty,
    grand_total: total,
  }
  const displayBreakdown = convertBreakdown(baseBreakdown, fxRate)
  const orderLineItems = quoteItems.map((item) => ({
    product_id: item.product_id ?? undefined,
    variant_id: item.variant_id ?? undefined,
    title: item.title,
    product_title: item.title,
    quantity: Number(item.quantity),
    unit_price: Math.round(num(item.unit_price)),
    is_tax_inclusive: false,
    metadata: { rfq_item_id: item.rfq_item_id, quotation_item_id: item.id },
  }))

  const checkoutSnapshot = {
    country_code: String(rfq.destination_country ?? countryCode).toUpperCase(),
    postal_code: shippingAddress.postal_code,
    display_currency: displayCurrency.toLowerCase(),
    charge_currency: "inr",
    fx: {
      base: "INR",
      quote: displayCurrency,
      rate_to_inr: fxRate,
      rate_source: "quotation",
      rate_captured_at: rateCapturedAt,
    },
    destination: null,
    shipping: {
      method: "quotation",
      allowed: true,
      blocked_reason: null,
      min_days: quote.delivery_min_days ?? null,
      max_days: quote.delivery_max_days ?? null,
    },
    breakdown: { base: baseBreakdown, display: displayBreakdown },
    lines: quoteItems.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      handle: null,
      title: item.title,
      quantity: Number(item.quantity),
      retail_price: null,
      unit_price: Math.round(num(item.unit_price)),
      line_total: Math.round(num(item.line_total)),
      display_unit_price: convertFromInr(Math.round(num(item.unit_price)), fxRate),
      display_line_total: convertFromInr(Math.round(num(item.line_total)), fxRate),
      price_source: "quotation",
      price_rule_id: null,
      unit_code: "piece",
      unit_label: "piece",
      hs_code: null,
      gst_rate: null,
      country_of_origin: "IN",
      weight_grams: null,
      packaging_type: null,
      vendor_id: quote.vendor_id ?? null,
    })),
    business_model: "marketplace",
    prepared_at: now.toISOString(),
  }

  const frozenTerms = {
    rfq_id: rfq.id,
    rfq_number: rfq.number,
    quotation_id: quote.id,
    quotation_version: quote.version,
    quotation_created_at: quote.created_at,
    vendor_id: quote.vendor_id ?? null,
    incoterms: quote.incoterms ?? null,
    delivery_min_days: quote.delivery_min_days ?? null,
    delivery_max_days: quote.delivery_max_days ?? null,
    delivery_text: quote.delivery_text ?? null,
    valid_until: new Date(quote.valid_until).toISOString(),
    accepted_at: now.toISOString(),
    fx: { base: "INR", quote: displayCurrency, rate_to_inr: fxRate },
    totals: baseBreakdown,
    display_totals: displayBreakdown,
    items: quoteItems.map((item) => ({
      rfq_item_id: item.rfq_item_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      title: item.title,
      quantity: Number(item.quantity),
      unit_price_inr: Math.round(num(item.unit_price)),
      line_total_inr: Math.round(num(item.line_total)),
    })),
    notes: quote.notes ?? null,
    terms: quote.terms ?? null,
  }

  let order: any
  try {
    const { result } = await createOrderWorkflow(container).run({
      input: {
        region_id: region.id,
        customer_id: rfq.customer_id,
        email: rfq.contact_email,
        currency_code: "inr",
        status: "pending",
        items: orderLineItems,
        shipping_address: shippingAddress,
        billing_address: shippingAddress,
        shipping_methods:
          landed > 0
            ? [
                {
                  name: `${quote.incoterms ?? "DDP"} freight, handling, duty & tax`,
                  amount: landed,
                },
              ]
            : [],
        metadata: {
          indikartz_checkout: checkoutSnapshot,
          indikartz_rfq: frozenTerms,
        },
      },
    })
    order = result
  } catch (error: any) {
    const message = error?.message ?? "Order could not be created from the quotation."
    return { ok: false, status: 422, error: message }
  }

  try {
    await captureOrderSnapshots(container, order.id)
  } catch {
    // The order.placed subscriber may also retry snapshot capture.
  }

  const actor: RfqActor = { type: "customer", id: input.customerId, email: rfq.contact_email }
  for (const other of (await rfqService.listQuotations({ rfq_id: rfq.id })) as any[]) {
    if (other.id === quote.id) continue
    if (other.status === "submitted") {
      await rfqService.updateQuotations({ id: other.id, status: "withdrawn" })
    }
  }
  await rfqService.updateQuotations({
    id: quote.id,
    status: "accepted",
    accepted_at: now,
    converted_order_id: order.id,
  })
  await rfqService.updateRfqs({
    id: rfq.id,
    status: "converted",
    converted_order_id: order.id,
    converted_at: now,
  })
  await addEvent(scope, {
    rfq_id: rfq.id,
    quotation_id: quote.id,
    event: "quote_accepted",
    actor,
    data: { version: quote.version, total_inr: total, order_id: order.id, display_currency: displayCurrency },
  })
  await addEvent(scope, {
    rfq_id: rfq.id,
    quotation_id: quote.id,
    event: "rfq_converted",
    actor,
    data: { order_id: order.id, order_display_id: order.display_id },
  })

  await queueNotification(scope, {
    template: "rfq.converted_buyer",
    recipient_type: "buyer",
    recipient_id: rfq.customer_id ?? null,
    recipient_email: rfq.contact_email,
    subject: `${rfq.number} accepted — order #${order.display_id} created`,
    payload: {
      rfq_id: rfq.id,
      rfq_number: rfq.number,
      order_id: order.id,
      order_display_id: order.display_id,
    },
    entity_id: rfq.id,
  })
  if (quote.vendor_id) {
    const { data: vendors } = await query.graph({
      entity: "vendor",
      fields: ["id", "company_name", "metadata"],
      filters: { id: quote.vendor_id },
    })
    const loginEmail = (vendors as any[])[0]?.metadata?.login_email
    if (loginEmail) {
      await queueNotification(scope, {
        template: "rfq.converted_vendor",
        recipient_type: "vendor",
        recipient_id: quote.vendor_id,
        recipient_email: loginEmail,
        subject: `${rfq.number} accepted — order #${order.display_id}`,
        payload: {
          rfq_id: rfq.id,
          rfq_number: rfq.number,
          order_id: order.id,
          order_display_id: order.display_id,
        },
        entity_id: rfq.id,
      })
    }
  }
  await queueNotification(scope, {
    template: "rfq.converted_ops",
    recipient_type: "admin",
    recipient_email: process.env.RFQ_ADMIN_EMAIL || process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
    subject: `${rfq.number} converted to order #${order.display_id}`,
    payload: { rfq_id: rfq.id, rfq_number: rfq.number, order_id: order.id },
    entity_id: rfq.id,
  })

  return { ok: true, order }
}

export async function overrideRfqStatus(
  scope: any,
  input: { rfqId: string; status: string; note?: string | null; actor: RfqActor }
): Promise<{ ok: true; rfq: any } | { ok: false; status: number; error: string }> {
  const rfqService = scope.resolve("rfq") as any
  if (!isValidOverrideStatus(input.status)) {
    return { ok: false, status: 400, error: "Unsupported RFQ status." }
  }
  let rfq: any
  try {
    rfq = await rfqService.retrieveRfq(input.rfqId)
  } catch {
    return { ok: false, status: 404, error: "RFQ not found." }
  }
  if (!rfq) return { ok: false, status: 404, error: "RFQ not found." }
  if (!canTransitionOverride(rfq.status, input.status)) {
    return {
      ok: false,
      status: 409,
      error: `Cannot override RFQ from ${rfq.status} to ${input.status}.`,
    }
  }
  const note = cleanText(input.note, 1000)
  const updated = await rfqService.updateRfqs({ id: rfq.id, status: input.status })
  await addEvent(scope, {
    rfq_id: rfq.id,
    event: "rfq_override",
    actor: input.actor,
    note: note || `Status changed from ${rfq.status} to ${input.status}`,
    data: { from: rfq.status, to: input.status },
  })
  return { ok: true, rfq: updated }
}
