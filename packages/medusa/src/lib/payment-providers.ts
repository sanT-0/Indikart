// Payment provider adapters (Phase 7). Pure module; no framework imports.
// `manual` is the dev default (immediate capture, mirrors the built-in manual
// provider); `cod` records cash-on-delivery obligations for India. Stripe and
// Razorpay are stubs with the exact contract live SDK integration will fill:
// they throw ProviderNotConfiguredError until the owner supplies keys.
// Webhook signature verification and event normalization are real and
// testable today — they only need the webhook secrets, not API keys.

import { createHmac, timingSafeEqual } from "node:crypto"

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

export interface RefundResult {
  provider: string
  provider_refund_ref: string
  status: "processed"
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
  async refund(input) {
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
  async refund(input) {
    // COD orders are not prepaid; refunds are cash/settlement adjustments.
    return {
      provider: "cod",
      provider_refund_ref: ref("ref_cod"),
      status: "processed",
      raw: { note: "COD refund recorded as settlement adjustment." },
    }
  },
}

const stubDriver = (name: PaymentProviderName): PaymentProviderDriver => ({
  name,
  configured: false,
  async createIntent() {
    throw new ProviderNotConfiguredError(name)
  },
  async refund() {
    throw new ProviderNotConfiguredError(name)
  },
})

const REGISTRY: Record<PaymentProviderName, PaymentProviderDriver> = {
  manual: manualDriver,
  cod: codDriver,
  stripe: stubDriver("stripe"),
  razorpay: stubDriver("razorpay"),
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
  provider: string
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

export function verifyStripeSignature(
  rawBody: string,
  header: string | null | undefined,
  secret: string
): boolean {
  if (!header || !secret) return false
  // Stripe-Signature: t=timestamp,v1=signature[,v1=...]
  const parts = Object.fromEntries(
    header.split(",").map((piece) => {
      const idx = piece.indexOf("=")
      return idx === -1 ? ["", ""] : [piece.slice(0, idx).trim(), piece.slice(idx + 1).trim()]
    })
  )
  const timestamp = parts.t
  const v1 = parts.v1
  if (!timestamp || !v1) return false
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")
  return safeEqualHex(expected, v1)
}

export function verifyRazorpaySignature(rawBody: string, signature: string | null | undefined, secret: string): boolean {
  if (!signature || !secret) return false
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex")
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
  type: "payment.captured" | "payment.failed" | "refund.processed" | "ignored"
  provider_reference: string | null
  amount: number | null
  currency_code: string | null
  raw_type?: string
}

const IGNORED = (rawType: string, eventId: string): NormalizedWebhookEvent => ({
  event_id: eventId,
  type: "ignored",
  provider_reference: null,
  amount: null,
  currency_code: null,
  raw_type: rawType,
})

export function normalizeWebhookEvent(
  provider: string,
  payload: Record<string, unknown>
): NormalizedWebhookEvent {
  const name = String(payload?.type ?? payload?.event ?? "")
  if (provider === "stripe") {
    const eventId = String(payload?.id ?? "")
    const obj = (payload?.data as any)?.object ?? {}
    const reference = String(obj.id ?? obj.payment_intent ?? obj.charge ?? "")
    const amount = Number(obj.amount ?? obj.amount_received ?? 0) || null
    const currency = obj.currency ? String(obj.currency).toLowerCase() : null
    if (name === "payment_intent.succeeded") return { event_id: eventId, type: "payment.captured", provider_reference: reference, amount, currency_code: currency, raw_type: name }
    if (name === "payment_intent.payment_failed") return { event_id: eventId, type: "payment.failed", provider_reference: reference, amount, currency_code: currency, raw_type: name }
    if (name === "charge.refund.updated" || name === "refund.updated") return { event_id: eventId, type: "refund.processed", provider_reference: reference, amount, currency_code: currency, raw_type: name }
    return IGNORED(name, eventId)
  }
  if (provider === "razorpay") {
    const eventId = String(payload?.event ?? "")
    // Razorpay wraps the record at payload.payment.entity / payload.refund.entity.
    const inner = (payload?.payload as any) ?? {}
    const entity =
      inner?.payment?.entity ??
      inner?.refund?.entity ??
      inner?.entity ??
      (payload?.payment as any)?.entity ??
      {}
    const razorpayEventId = String(inner?.payment_id ?? entity.id ?? "")
    const reference = String(entity.id ?? razorpayEventId)
    const amount = Number(entity.amount ?? 0) || null
    const currency = entity.currency ? String(entity.currency).toLowerCase() : null
    if (name === "payment.captured") return { event_id: razorpayEventId || String(entity.order_id ?? ""), type: "payment.captured", provider_reference: reference, amount, currency_code: currency, raw_type: name }
    if (name === "payment.failed") return { event_id: razorpayEventId || String(entity.order_id ?? ""), type: "payment.failed", provider_reference: reference, amount, currency_code: currency, raw_type: name }
    if (name === "refund.processed") return { event_id: razorpayEventId || String(entity.id ?? ""), type: "refund.processed", provider_reference: reference, amount, currency_code: currency, raw_type: name }
    return IGNORED(name, eventId || name)
  }
  return IGNORED(name, String(payload?.id ?? name))
}
