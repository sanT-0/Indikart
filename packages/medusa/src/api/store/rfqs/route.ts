import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { resolveBuyerType, resolveCheckoutEstimate } from "../../../lib/checkout-estimate"
import {
  addEvent,
  cleanText,
  createRfqWithNumber,
  queueNotification,
} from "../../../lib/rfq-service"

const MAX_ATTACHMENTS = 3
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
])

function parseAttachments(input: unknown):
  | { ok: true; rows: { file_name: string; mime_type: string; byte_size: number; content_base64: string }[] }
  | { ok: false; error: string } {
  if (input == null) return { ok: true, rows: [] }
  if (!Array.isArray(input)) return { ok: false, error: "Attachments must be a list." }
  if (input.length > MAX_ATTACHMENTS) {
    return { ok: false, error: `Attach at most ${MAX_ATTACHMENTS} files.` }
  }
  const rows: { file_name: string; mime_type: string; byte_size: number; content_base64: string }[] = []
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid attachment." }
    const item = raw as Record<string, unknown>
    const fileName = cleanText(item.file_name, 160).replace(/[\\/]/g, "_")
    if (!fileName) return { ok: false, error: "Attachment file name is required." }
    const mimeType = cleanText(item.mime_type, 120) || "application/octet-stream"
    if (!ALLOWED_MIME.has(mimeType)) {
      return { ok: false, error: `Attachment type ${mimeType} is not supported.` }
    }
    const rawBase64 = cleanText(item.content_base64, MAX_ATTACHMENT_BYTES * 2)
    const base64 = rawBase64.includes(",") ? rawBase64.slice(rawBase64.indexOf(",") + 1) : rawBase64
    if (!base64 || !/^[A-Za-z0-9+/=\s]+$/.test(base64)) {
      return { ok: false, error: `Attachment ${fileName} is not valid base64.` }
    }
    const buffer = Buffer.from(base64, "base64")
    if (!buffer.length) return { ok: false, error: `Attachment ${fileName} is empty.` }
    if (buffer.length > MAX_ATTACHMENT_BYTES) {
      return { ok: false, error: `Attachment ${fileName} is larger than 5 MB.` }
    }
    rows.push({
      file_name: fileName,
      mime_type: mimeType,
      byte_size: buffer.length,
      content_base64: buffer.toString("base64"),
    })
  }
  return { ok: true, rows }
}

// Buyer submits a quotation request (RFQ) for one or more products.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer to request a quotation." })
    return
  }
  const body = (req.body ?? {}) as Record<string, any>
  const rawItems = Array.isArray(body.items) ? body.items : []
  if (!rawItems.length) {
    res.status(400).json({ message: "Add at least one product to the quotation request." })
    return
  }
  if (rawItems.length > 50) {
    res.status(400).json({ message: "A quotation request can contain at most 50 items." })
    return
  }

  const items: { product_id: string; variant_id: string | null; quantity: number; notes: string | null }[] = []
  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object") continue
    const productId = cleanText(raw.product_id, 120)
    const quantity = Number(raw.quantity)
    if (!productId) {
      res.status(400).json({ message: "Each RFQ item needs a product." })
      return
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) {
      res.status(400).json({ message: "Quantity must be a whole number between 1 and 1,000,000." })
      return
    }
    items.push({
      product_id: productId,
      variant_id: cleanText(raw.variant_id, 120) || null,
      quantity,
      notes: cleanText(raw.notes, 500) || null,
    })
  }
  if (!items.length) {
    res.status(400).json({ message: "Add at least one valid product to the quotation request." })
    return
  }

  const countryCode = cleanText(body.destination_country ?? body.country_code, 2).toUpperCase()
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    res.status(400).json({ message: "Destination country must be a 2-letter code." })
    return
  }

  const attachments = parseAttachments(body.attachments)
  if (!attachments.ok) {
    res.status(400).json({ message: attachments.error })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const rfqService = req.scope.resolve("rfq") as any
  const buyer = req.scope.resolve("buyer") as any

  const [customers] = await Promise.all([
    query.graph({
      entity: "customer",
      fields: ["id", "email", "first_name", "last_name", "phone"],
      filters: { id: customerId },
    }),
  ])
  const customer = (customers.data as any[])[0]
  if (!customer?.email) {
    res.status(401).json({ message: "Buyer account not found." })
    return
  }
  const [profile] = await buyer.listBuyerProfiles({ customer_id: customerId })
  const [business] = await buyer.listBusinessProfiles({ customer_id: customerId })
  const buyerType = await resolveBuyerType(req.scope, customerId)

  const productIds = Array.from(new Set(items.map((i) => i.product_id)))
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "title",
      "metadata",
      "variants.id",
      "vendor.*",
    ],
    filters: { id: { $in: productIds }, status: "published" },
  })
  const productById = new Map((products as any[]).map((p) => [p.id, p]))
  const catalog = req.scope.resolve("catalog_extension") as any
  const extensions = await catalog.listProductExtensions({ product_id: { $in: productIds } })
  const extByProduct = new Map((extensions as any[]).map((e) => [e.product_id, e]))

  let estimate: any = null
  try {
    estimate = await resolveCheckoutEstimate(req.scope, {
      items: items.map((i) => ({ product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity })),
      countryCode,
      currencyCode: cleanText(body.target_currency, 3) || profile?.preferred_currency || null,
      buyerType,
    })
  } catch {
    estimate = null
  }

  const resolvedItems: any[] = []
  for (let index = 0; index < items.length; index++) {
    const item = items[index]
    const product = productById.get(item.product_id) as any
    if (!product) {
      res.status(400).json({ message: "One of the products in this RFQ is not available." })
      return
    }
    const variant = item.variant_id
      ? (product.variants ?? []).find((v: any) => v.id === item.variant_id)
      : product.variants?.[0]
    if (item.variant_id && !variant) {
      res.status(400).json({ message: `${product.title} variant is not available.` })
      return
    }
    const ext = extByProduct.get(product.id) as any
    if (ext && ext.negotiated_pricing_allowed === false) {
      res.status(400).json({ message: `${product.title} is not open to quotation pricing.` })
      return
    }
    const line = estimate?.lines?.[index]
    const variantId = variant?.id ?? item.variant_id ?? null
    resolvedItems.push({
      product_id: product.id,
      variant_id: variantId,
      vendor_id: product.vendor?.id ?? null,
      title: product.title,
      handle: product.handle ?? null,
      quantity: item.quantity,
      unit_code: ext?.unit_code ?? "piece",
      retail_price: Number(line?.retail_price ?? 0),
      line_reason: line?.action === "rfq" ? line?.code ?? "rfq" : "buyer_request",
      notes: item.notes,
      _vendorEmail: product.vendor?.metadata?.login_email ?? null,
      _vendorName: product.vendor?.company_name ?? null,
    })
  }

  const vendorIds = Array.from(new Set(resolvedItems.map((i) => i.vendor_id).filter(Boolean)))
  const singleVendor = vendorIds.length === 1 ? String(vendorIds[0]) : null
  const lineReasons = resolvedItems.map((i) => i.line_reason)
  const pathReason = lineReasons.every((r) => r === "rfq_only")
    ? "rfq_only"
    : lineReasons.some((r) => r === "rfq_quantity" || r === "rfq_only")
      ? lineReasons.find((r) => r !== "buyer_request") ?? "buyer_request"
      : "buyer_request"

  const shippingAddress =
    body.shipping_address && typeof body.shipping_address === "object"
      ? {
          address_1: cleanText(body.shipping_address.address_1, 200) || null,
          address_2: cleanText(body.shipping_address.address_2, 200) || null,
          city: cleanText(body.shipping_address.city, 100) || null,
          province: cleanText(body.shipping_address.province, 100) || null,
          postal_code:
            cleanText(body.shipping_address.postal_code ?? body.destination_postal_code, 32) || null,
          country_code: countryCode,
        }
      : null

  const contactEmail = cleanText(body.contact_email, 320) || customer.email
  if (!contactEmail || !contactEmail.includes("@")) {
    res.status(400).json({ message: "A valid contact email is required." })
    return
  }
  const contactName =
    cleanText(body.contact_name, 160) ||
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    null
  const inccotermsRaw = cleanText(body.incoterms, 12).toUpperCase() || null
  if (inccotermsRaw && !/^[A-Z]{3}$/.test(inccotermsRaw)) {
    res.status(400).json({ message: "Incoterms must be a 3-letter code such as DDP or FOB." })
    return
  }

  const targetCurrency = String(estimate?.fx?.quote ?? "INR").toUpperCase()
  const fxRateToInr = Number(estimate?.fx?.rate_to_inr ?? 1) || 1

  const rfq = await createRfqWithNumber(req.scope, {
    customer_id: customerId,
    contact_email: contactEmail,
    contact_name: contactName,
    company_name: cleanText(body.company_name, 160) || business?.company_name || null,
    contact_phone: cleanText(body.contact_phone, 40) || customer.phone || profile?.phone || null,
    buyer_type: buyerType,
    destination_country: countryCode,
    destination_postal_code: cleanText(body.destination_postal_code, 32) || null,
    destination_city: cleanText(body.destination_city, 100) || null,
    shipping_address: shippingAddress,
    incoterms: inccotermsRaw,
    target_currency: targetCurrency,
    fx_rate_to_inr: fxRateToInr,
    status: "submitted",
    source: cleanText(body.source, 30) || "storefront",
    path_reason: pathReason,
    assigned_vendor_id: singleVendor,
    notes: cleanText(body.notes, 2000) || null,
    metadata: {
      estimate_breakdown: estimate?.breakdown ?? null,
      display_currency: targetCurrency,
      fx: estimate?.fx ?? null,
    },
  })

  for (const row of resolvedItems) {
    await rfqService.createRfqItems({
      rfq_id: rfq.id,
      product_id: row.product_id,
      variant_id: row.variant_id,
      vendor_id: row.vendor_id,
      title: row.title,
      handle: row.handle,
      quantity: row.quantity,
      unit_code: row.unit_code,
      retail_price: row.retail_price,
      line_reason: row.line_reason,
      notes: row.notes,
    })
  }

  if (attachments.rows.length) {
    for (const file of attachments.rows) {
      await rfqService.createRfqAttachments({
        rfq_id: rfq.id,
        uploaded_by_type: "customer",
        uploaded_by_id: customerId,
        ...file,
      })
    }
  }

  const actor = { type: "customer" as const, id: customerId, email: customer.email }
  await addEvent(req.scope, {
    rfq_id: rfq.id,
    event: "rfq_submitted",
    actor,
    note: cleanText(body.notes, 500) || null,
    data: {
      path_reason: pathReason,
      items: resolvedItems.length,
      destination_country: countryCode,
      target_currency: targetCurrency,
    },
  })

  await queueNotification(req.scope, {
    template: "rfq.submitted_buyer",
    recipient_type: "buyer",
    recipient_id: customerId,
    recipient_email: contactEmail,
    subject: `Quotation request ${rfq.number} received`,
    payload: {
      rfq_id: rfq.id,
      rfq_number: rfq.number,
      destination_country: countryCode,
      items: resolvedItems.map((i) => ({ title: i.title, quantity: i.quantity })),
    },
    entity_id: rfq.id,
  })

  const notifiedVendors = new Set<string>()
  for (const row of resolvedItems) {
    if (!row.vendor_id || !row._vendorEmail) continue
    if (notifiedVendors.has(row.vendor_id)) continue
    notifiedVendors.add(row.vendor_id)
    await queueNotification(req.scope, {
      template: "rfq.submitted_vendor",
      recipient_type: "vendor",
      recipient_id: row.vendor_id,
      recipient_email: row._vendorEmail,
      subject: `New RFQ ${rfq.number} from ${rfq.company_name ?? contactName ?? "a buyer"}`,
      payload: {
        rfq_id: rfq.id,
        rfq_number: rfq.number,
        destination_country: countryCode,
        items: resolvedItems
          .filter((i) => i.vendor_id === row.vendor_id)
          .map((i) => ({ title: i.title, quantity: i.quantity })),
      },
      entity_id: rfq.id,
    })
  }

  await queueNotification(req.scope, {
    template: "rfq.submitted_ops",
    recipient_type: "admin",
    recipient_email: process.env.RFQ_ADMIN_EMAIL || process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
    subject: `New RFQ ${rfq.number} · ${countryCode}`,
    payload: {
      rfq_id: rfq.id,
      rfq_number: rfq.number,
      destination_country: countryCode,
      path_reason: pathReason,
      assigned_vendor_id: singleVendor,
    },
    entity_id: rfq.id,
  })

  res.status(201).json({
    rfq: { id: rfq.id, number: rfq.number, status: rfq.status, created_at: rfq.created_at },
  })
}
