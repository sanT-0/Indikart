// Payment provider adapters (Phase 7). Pure module; no framework imports.
// `manual` is the dev default (immediate capture, mirrors the built-in manual
// provider); `cod` records cash-on-delivery obligations for India. Stripe and
// Razorpay are live drivers when their keys are set. Webhook signature
// verification and event normalization are pure and testable without credentials.

import { createHmac, timingSafeEqual } from "node:crypto"
import Stripe from "stripe"

export const PAYMENT_PROVIDERS = ["manual", "cod", "stripe", "razorpay"] as const
export type PaymentProviderName = (typeof PAYMENT_PROVIDERS)[number]

export const PAYMENT_STATUSES = [
  "requires_payment",
  "pending",
  "captured",
  "failed",
  "refunded",
  "partially_refunded",
] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export interface PaymentIntentInput {
  order_id: string
  amount: number // minor units
  currency_code: string
  provider: string
  metadata?: Record<string, unknown>
  receipt_email?: string | null
  idempotency_key?: string
}

export interface PaymentIntent {
  provider: string
  provider_reference: string
  status: PaymentStatus
  client_secret?: string | null
  raw?: Record<string, unknown>
}

export interface RefundInput {
  provider: string
  provider_reference: string
  payment_reference?: string | null
  amount: number // minor units
  currency_code: string
  reason?: string | null
}

export type RefundOutcomeStatus = "pending" | "processed" | "failed"

export interface RefundResult {
  provider: string
  provider_refund_ref: string
  status: RefundOutcomeStatus
  raw?: Record<string, unknown>
}

export interface PaymentProviderDriver {
  name: PaymentProviderName
  configured: boolean
  createIntent(input: PaymentIntentInput): Promise<PaymentIntent>
  refund(input: RefundInput): Promise<RefundResult>
}

export class ProviderNotConfiguredError extends Error {
  provider: string
  constructor(provider: string) {
    super(
      `Payment provider '${provider}' is not configured. Live payment integration needs owner credentials (STRIPE_API_KEY / RAZORPAY_KEY_ID+SECRET); 'manual' and 'cod' work without them.`
    )
    this.name = "ProviderNotConfiguredError"
    this.provider = provider
  }
}

const ref = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

const manualDriver: PaymentProviderDriver = {
  name: "manual",
  configured: true,
  async createIntent(input) {
    // Dev driver: the built-in manual provider captures immediately.
    return {
      provider: "manual",
      provider_reference: ref("pay_manual"),
      status: "captured",
      client_secret: null,
      raw: { order_id: input.order_id, amount: input.amount, currency: input.currency_code },
    }
  },
  async refund(_input) {
    return {
      provider: "manual",
      provider_refund_ref: ref("ref_manual"),
      status: "processed",
      raw: { note: "Manual refund recorded locally; settle outside the platform." },
    }
  },
}

const codDriver: PaymentProviderDriver = {
  name: "cod",
  configured: true,
  async createIntent(input) {
    // Cash on delivery: no online capture; collected at delivery (India only).
    return {
      provider: "cod",
      provider_reference: ref("pay_cod"),
      status: "pending",
      client_secret: null,
      raw: { order_id: input.order_id, amount: input.amount, currency: input.currency_code },
    }
  },
  async refund(_input) {
    // COD orders are not prepaid; refunds are cash/settlement adjustments.
    return {
      provider: "cod",
      provider_refund_ref: ref("ref_cod"),
      status: "processed",
      raw: { note: "COD refund recorded as settlement adjustment." },
    }
  },
}

const stripeDriver: PaymentProviderDriver = {
  name: "stripe",
  get configured() {
    return Boolean(String(process.env.STRIPE_API_KEY ?? "").trim())
  },
  async createIntent(input) {
    const key = String(process.env.STRIPE_API_KEY ?? "").trim()
    if (!key) {
      throw new ProviderNotConfiguredError("stripe")
    }
    const stripe = new Stripe(key)
    const requestOptions = input.idempotency_key
      ? { idempotencyKey: input.idempotency_key }
      : undefined
    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: input.amount,
        currency: input.currency_code,
        automatic_payment_methods: { enabled: true },
        ...(input.receipt_email ? { receipt_email: input.receipt_email } : {}),
        metadata: { ...(input.metadata ?? {}), order_id: input.order_id },
      },
      requestOptions
    )
    return {
      provider: "stripe",
      provider_reference: paymentIntent.id,
      status: paymentIntent.status === "succeeded" ? "captured" : "requires_payment",
      client_secret: paymentIntent.client_secret ?? null,
      raw: { payment_intent: paymentIntent },
    }
  },
  async refund(input) {
    const key = String(process.env.STRIPE_API_KEY ?? "").trim()
    if (!key) {
      throw new ProviderNotConfiguredError("stripe")
    }
    const stripe = new Stripe(key)
    // Stripe only accepts its fixed reason enum; free-form notes live in metadata.
    const stripeReason =
      input.reason === "duplicate" ||
      input.reason === "fraudulent" ||
      input.reason === "requested_by_customer"
        ? input.reason
        : "requested_by_customer"
    const refund = await stripe.refunds.create({
      payment_intent: input.provider_reference,
      amount: input.amount,
      reason: stripeReason,
      metadata: {
        payment_record: input.payment_reference ?? "",
        note: String(input.reason ?? "").slice(0, 200),
      },
    })
    return {
      provider: "stripe",
      provider_refund_ref: refund.id,
      status: mapStripeRefundStatus(refund.status),
      raw: { refund, stripe_status: refund.status },
    }
  },
}

export function mapStripeRefundStatus(status: string | null | undefined): RefundOutcomeStatus {
  const value = String(status ?? "").trim().toLowerCase()
  if (value === "succeeded" || value === "processed") return "processed"
  if (value === "failed" || value === "canceled" || value === "cancelled") return "failed"
  return "pending"
}

export function mapRazorpayRefundStatus(status: string | null | undefined): RefundOutcomeStatus {
  const value = String(status ?? "").trim().toLowerCase()
  if (value === "processed") return "processed"
  if (value === "failed") return "failed"
  return "pending"
}

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1"

export function getRazorpayKeyId(): string {
  return String(process.env.RAZORPAY_KEY_ID ?? "").trim()
}

function razorpayKeys(): { keyId: string; keySecret: string } | null {
  const keyId = getRazorpayKeyId()
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET ?? "").trim()
  if (!keyId || !keySecret) return null
  return { keyId, keySecret }
}

async function razorpayRequest(
  keys: { keyId: string; keySecret: string },
  method: "GET" | "POST",
  path: string,
  body?: Record<string, unknown>
): Promise<Record<string, any>> {
  const res = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    method,
    headers: {
      authorization: `Basic ${Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = (await res.json().catch(() => ({}))) as Record<string, any>
  if (!res.ok) {
    const description = String(payload?.error?.description ?? payload?.error?.message ?? "").trim()
    throw new Error(
      `Razorpay ${method} ${path} failed (${res.status})${description ? `: ${description}` : ""}`
    )
  }
  return payload
}

const razorpayDriver: PaymentProviderDriver = {
  name: "razorpay",
  get configured() {
    return Boolean(razorpayKeys())
  },
  async createIntent(input) {
    const keys = razorpayKeys()
    if (!keys) {
      throw new ProviderNotConfiguredError("razorpay")
    }
    const notes: Record<string, string> = { order_id: input.order_id }
    for (const [key, value] of Object.entries(input.metadata ?? {})) {
      if (value !== null && value !== undefined && value !== "") {
        notes[key] = String(value).slice(0, 256)
      }
    }
    const order = await razorpayRequest(keys, "POST", "/orders", {
      amount: input.amount,
      currency: String(input.currency_code ?? "inr").toUpperCase(),
      receipt: input.order_id.slice(0, 40),
      notes,
    })
    if (!order?.id) {
      throw new Error("Razorpay did not return an order id.")
    }
    return {
      provider: "razorpay",
      provider_reference: String(order.id),
      status: "requires_payment",
      client_secret: null,
      raw: { razorpay_order_id: String(order.id), razorpay_key_id: keys.keyId, razorpay_order: order },
    }
  },
  async refund(input) {
    const keys = razorpayKeys()
    if (!keys) {
      throw new ProviderNotConfiguredError("razorpay")
    }
    const paymentId = String(input.provider_reference ?? "").trim()
    if (!paymentId) {
      throw new Error("Razorpay refund needs the captured payment id.")
    }
    const notes: Record<string, string> = {}
    if (input.payment_reference) notes.payment_record = String(input.payment_reference).slice(0, 256)
    if (input.reason) notes.note = String(input.reason).slice(0, 256)
    const refund = await razorpayRequest(
      keys,
      "POST",
      `/payments/${encodeURIComponent(paymentId)}/refund`,
      { amount: input.amount, ...(Object.keys(notes).length ? { notes } : {}) }
    )
    if (!refund?.id) {
      throw new Error("Razorpay did not return a refund id.")
    }
    return {
      provider: "razorpay",
      provider_refund_ref: String(refund.id),
      status: mapRazorpayRefundStatus(refund.status),
      raw: { refund },
    }
  },
}

const REGISTRY: Record<PaymentProviderName, PaymentProviderDriver> = {
  manual: manualDriver,
  cod: codDriver,
  stripe: stripeDriver,
  razorpay: razorpayDriver,
}

export function getPaymentProvider(name?: string | null): PaymentProviderDriver {
  const key = String(name ?? "manual").trim().toLowerCase()
  const driver = REGISTRY[key as PaymentProviderName]
  if (!driver) {
    throw new Error(`Unknown payment provider '${key}'. Available: ${PAYMENT_PROVIDERS.join(", ")}.`)
  }
  return driver
}

export function listPaymentProviders(): { name: string; configured: boolean }[] {
  return PAYMENT_PROVIDERS.map((name) => ({ name, configured: REGISTRY[name].configured }))
}

// Currency charging decision (Phase 7 task 2): the platform charges in INR for
// every provider until a provider declares multi-currency support; the buyer's
// display currency stays as-is. Pure so the rule is unit-tested and auditable.
export function resolveChargeCurrency(
  displayCurrency: string | null | undefined,
  _provider: string
): { charge_currency: string; display_currency: string | null; charged_in_display: boolean } {
  const display = String(displayCurrency ?? "").trim().toLowerCase() || null
  return {
    charge_currency: "inr",
    display_currency: display,
    charged_in_display: false,
  }
}

// ---------------------------------------------------------------------------
// Webhook signature verification (real crypto; testable with dev secrets)
// ---------------------------------------------------------------------------

export const STRIPE_SIGNATURE_TOLERANCE_SECONDS = 300

export function verifyStripeSignature(
  rawBody: string,
  header: string | null | undefined,
  secret: string,
  toleranceSeconds: number = STRIPE_SIGNATURE_TOLERANCE_SECONDS
): boolean {
  if (!header || !secret) return false
  // Stripe-Signature: t=timestamp,v1=signature[,v1=...] (multiple v1 during secret rotation)
  let timestamp = ""
  const signatures: string[] = []
  for (const rawPiece of header.split(",")) {
    const piece = rawPiece.trim()
    const idx = piece.indexOf("=")
    if (idx === -1) continue
    const key = piece.slice(0, idx).trim()
    const value = piece.slice(idx + 1).trim()
    if (key === "t" && !timestamp) timestamp = value
    if (key === "v1" && value) signatures.push(value)
  }
  if (!timestamp || !signatures.length) return false
  const ts = Number(timestamp)
  if (!Number.isFinite(ts)) return false
  if (toleranceSeconds > 0 && Math.abs(Math.floor(Date.now() / 1000) - ts) > toleranceSeconds) {
    return false
  }
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")
  return signatures.some((signature) => safeEqualHex(expected, signature))
}

export function verifyRazorpaySignature(rawBody: string, signature: string | null | undefined, secret: string): boolean {
  if (!signature || !secret) return false
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex")
  return safeEqualHex(expected, String(signature))
}

// Razorpay Checkout success handler signature: HMAC-SHA256 of
// "<razorpay_order_id>|<razorpay_payment_id>" using RAZORPAY_KEY_SECRET.
export function verifyRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string | null | undefined,
  keySecret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !signature || !keySecret) return false
  const expected = createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex")
  return safeEqualHex(expected, String(signature))
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex")
  const bufB = Buffer.from(b, "hex")
  if (bufA.length !== bufB.length || bufA.length === 0) return false
  return timingSafeEqual(bufA, bufB)
}

// ---------------------------------------------------------------------------
// Webhook event normalization (provider payloads → one shape)
// ---------------------------------------------------------------------------

export interface NormalizedWebhookEvent {
  event_id: string
  type:
    | "payment.captured"
    | "payment.failed"
    | "refund.processed"
    | "refund.pending"
    | "refund.failed"
    | "ignored"
  provider_reference: string | null
  payment_reference?: string | null
  amount: number | null
  currency_code: string | null
  raw_type?: string
}

const REFUND_EVENT_NAMES = new Set(["refund.updated", "charge.refund.updated", "refund.failed", "charge.refund.failed"])

const IGNORED = (rawType: string, eventId: string): NormalizedWebhookEvent => ({
  event_id: eventId,
  type: "ignored",
  provider_reference: null,
  amount: null,
  currency_code: null,
  raw_type: rawType,
})

function refundEventType(name: string, status: unknown): NormalizedWebhookEvent["type"] {
  const mapped = name.includes("failed") ? "failed" : mapStripeRefundStatus(String(status ?? ""))
  if (mapped === "processed") return "refund.processed"
  if (mapped === "failed") return "refund.failed"
  return "refund.pending"
}

export function normalizeWebhookEvent(
  provider: string,
  payload: Record<string, unknown>,
  options: { event_id?: string } = {}
): NormalizedWebhookEvent {
  const name = String(payload?.type ?? payload?.event ?? "")
  if (provider === "stripe") {
    const eventId = String(payload?.id ?? options.event_id ?? "")
    const obj = (payload?.data as any)?.object ?? {}
    const reference = String(obj.id ?? obj.payment_intent ?? obj.charge ?? "")
    const amount = Number(obj.amount ?? obj.amount_received ?? 0) || null
    const currency = obj.currency ? String(obj.currency).toLowerCase() : null
    if (name === "payment_intent.succeeded") return { event_id: eventId, type: "payment.captured", provider_reference: reference, payment_reference: reference, amount, currency_code: currency, raw_type: name }
    if (name === "payment_intent.payment_failed") return { event_id: eventId, type: "payment.failed", provider_reference: reference, payment_reference: reference, amount, currency_code: currency, raw_type: name }
    if (REFUND_EVENT_NAMES.has(name)) {
      const paymentReference = String(obj.payment_intent ?? "").trim() || null
      return {
        event_id: eventId,
        type: refundEventType(name, obj.status),
        provider_reference: reference,
        payment_reference: paymentReference,
        amount,
        currency_code: currency,
        raw_type: name,
      }
    }
    return IGNORED(name, eventId)
  }
  if (provider === "razorpay") {
    const headerEventId = String(options.event_id ?? "").trim()
    const eventType = String(payload?.event ?? "")
    // Razorpay wraps the record at payload.payment.entity / payload.refund.entity.
    const inner = (payload?.payload as any) ?? {}
    const entity =
      inner?.payment?.entity ??
      inner?.refund?.entity ??
      inner?.entity ??
      (payload?.payment as any)?.entity ??
      {}
    const entityId = String(entity.id ?? "")
    const eventId = headerEventId || entityId || eventType
    const reference = String(entity.id ?? eventType)
    const orderId = String(entity.order_id ?? "").trim() || null
    const amount = Number(entity.amount ?? 0) || null
    const currency = entity.currency ? String(entity.currency).toLowerCase() : null
    if (eventType === "payment.captured") return { event_id: eventId, type: "payment.captured", provider_reference: reference, payment_reference: orderId ?? reference, amount, currency_code: currency, raw_type: eventType }
    if (eventType === "payment.failed") return { event_id: eventId, type: "payment.failed", provider_reference: reference, payment_reference: orderId ?? reference, amount, currency_code: currency, raw_type: eventType }
    if (eventType === "refund.processed") return { event_id: eventId, type: "refund.processed", provider_reference: reference, payment_reference: String(entity.payment_id ?? "").trim() || null, amount, currency_code: currency, raw_type: eventType }
    if (eventType === "refund.failed") return { event_id: eventId, type: "refund.failed", provider_reference: reference, payment_reference: String(entity.payment_id ?? "").trim() || null, amount, currency_code: currency, raw_type: eventType }
    return IGNORED(eventType, eventId || eventType)
  }
  return IGNORED(name, String(payload?.id ?? options.event_id ?? name))
}
