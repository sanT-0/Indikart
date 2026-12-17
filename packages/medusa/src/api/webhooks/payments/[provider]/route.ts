import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  normalizeWebhookEvent,
  verifyRazorpaySignature,
  verifyStripeSignature,
} from "../../../../lib/payment-providers"
import { queueOrderNotification, writeOrderStatus } from "../../../../lib/business-models"

// Public payment provider webhook endpoint. Security = provider signature over
// the raw body (verified below); idempotency = unique payment_webhook_event row
// per provider event id. Secrets come from STRIPE_WEBHOOK_SECRET /
// RAZORPAY_WEBHOOK_SECRET; without them the provider answers 503.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const provider = String(req.params.provider ?? "").trim().toLowerCase()
  if (provider !== "stripe" && provider !== "razorpay") {
    res.status(400).json({ message: "Unsupported payment provider webhook." })
    return
  }

  const secret = String(
    provider === "stripe" ? process.env.STRIPE_WEBHOOK_SECRET : process.env.RAZORPAY_WEBHOOK_SECRET
  ).trim()
  if (!secret) {
    res.status(503).json({ message: `Webhook secret for '${provider}' is not configured.` })
    return
  }

  const rawBody = (req as any).rawBody
  const raw = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : JSON.stringify(req.body ?? {})
  const signature =
    provider === "stripe"
      ? (req.headers["stripe-signature"] as string | undefined)
      : (req.headers["x-razorpay-signature"] as string | undefined)
  const valid =
    provider === "stripe"
      ? verifyStripeSignature(raw, signature, secret)
      : verifyRazorpaySignature(raw, signature, secret)
  if (!valid) {
    res.status(400).json({ message: "Invalid webhook signature." })
    return
  }

  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(raw)
  } catch {
    res.status(400).json({ message: "Invalid webhook payload." })
    return
  }

  const ext = req.scope.resolve("order_extension") as any
  const event = normalizeWebhookEvent(provider, payload)

  // Idempotency: a successfully processed/ignored event id is a no-op
  // duplicate. Failed events stay reprocessable so provider retries work.
  const existing = (await ext.listPaymentWebhookEvents({ provider, event_id: event.event_id })) as any[]
  const existingRow = existing[0] ?? null
  if (existingRow && existingRow.status !== "failed") {
    res.status(200).json({ ok: true, duplicate: true, event_id: event.event_id })
    return
  }

  const recordEvent = async (status: string, error?: string | null, paymentRecordId?: string | null) => {
    if (existingRow) {
      await ext.updatePaymentWebhookEvents({
        id: existingRow.id,
        status,
        error: error ?? null,
        payment_record_id: paymentRecordId ?? null,
        processed_at: new Date(),
      })
      return
    }
    await ext.createPaymentWebhookEvents({
      provider,
      event_id: event.event_id || `fallback_${Date.now()}`,
      type: event.type,
      payload: payload as any,
      payment_record_id: paymentRecordId ?? null,
      status,
      error: error ?? null,
      processed_at: new Date(),
    })
  }

  if (event.type === "ignored") {
    await recordEvent("ignored")
    res.status(200).json({ ok: true, ignored: true })
    return
  }

  try {
    // Locate the payment record for this provider reference.
    const records = event.provider_reference
      ? ((await ext.listPaymentRecords({
          provider,
          provider_reference: event.provider_reference,
        })) as any[])
      : []
    const record = records[0] ?? null

    if (event.type === "payment.captured") {
      if (record) {
        await ext.updatePaymentRecords({
          id: record.id,
          status: "captured",
          captured_at: new Date(),
          failure_reason: null,
          raw_payload: payload as any,
        })
      } else {
        // Webhook-first flow: no local record yet (e.g. session created on the
        // provider side). Store what we know; ops can reconcile from /payments.
        await recordEvent("processed", null, null)
        res.status(200).json({ ok: true, matched: false, reason: "no_payment_record" })
        return
      }
      const order = await orderOfRecord(req.scope, record.order_id)
      await writeOrderStatus(req.scope, {
        order_id: record.order_id,
        scope: "payment",
        status: "payment_captured",
        note: `${provider} payment captured (${event.event_id})`,
        changed_by: "webhook",
      })
      if (order?.email) {
        await queueOrderNotification(req.scope, {
          template: "payment.confirmed",
          recipient_type: "buyer",
          recipient_email: order.email,
          subject: `Payment confirmed for order #${order.display_id ?? order.id}`,
          payload: { order_id: record.order_id, display_id: order.display_id, provider },
          entity_type: "order",
          entity_id: record.order_id,
        })
      }
      await recordEvent("processed", null, record.id)
      res.status(200).json({ ok: true, matched: true, payment_record_id: record.id })
      return
    }

    if (event.type === "payment.failed") {
      if (record) {
        await ext.updatePaymentRecords({
          id: record.id,
          status: "failed",
          failure_reason: `Webhook ${event.event_id}: payment failed`,
          raw_payload: payload as any,
        })
        const order = await orderOfRecord(req.scope, record.order_id)
        await writeOrderStatus(req.scope, {
          order_id: record.order_id,
          scope: "payment",
          status: "payment_failed",
          note: `${provider} payment failed (${event.event_id})`,
          changed_by: "webhook",
        })
        if (order?.email) {
          await queueOrderNotification(req.scope, {
            template: "payment.failed",
            recipient_type: "buyer",
            recipient_email: order.email,
            subject: `Payment could not be completed for order #${order.display_id ?? order.id}`,
            payload: { order_id: record.order_id, display_id: order.display_id, provider },
            entity_type: "order",
            entity_id: record.order_id,
          })
        }
      }
      await recordEvent("processed", null, record?.id ?? null)
      res.status(200).json({ ok: true, matched: Boolean(record) })
      return
    }

    if (event.type === "refund.processed") {
      // Confirm the matching Phase 5 refund row when the provider ref matches.
      const refunds = ((await ext.listOrderRefunds({})) as any[]).filter(
        (refund) => refund.provider_refund_ref && refund.provider_refund_ref === event.provider_reference
      )
      for (const refund of refunds) {
        if (refund.status !== "processed") {
          await ext.updateOrderRefunds({ id: refund.id, status: "processed", processed_at: new Date() })
        }
      }
      if (record) {
        await ext.updatePaymentRecords({
          id: record.id,
          status: record.status === "refunded" ? "refunded" : "partially_refunded",
          raw_payload: payload as any,
        })
      }
      await recordEvent("processed", null, record?.id ?? null)
      res.status(200).json({ ok: true, refunds_confirmed: refunds.length })
      return
    }

    await recordEvent("ignored")
    res.status(200).json({ ok: true, ignored: true })
  } catch (err: any) {
    // Record the failure so the event is auditable; providers retry on 5xx.
    const message = String(err?.message ?? err).slice(0, 500)
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as any
    logger.error(`[payment-webhook] ${provider} ${event.event_id}: ${message}`)
    try {
      await recordEvent("failed", message)
    } catch {
      // never throw from the error path
    }
    if (!res.headersSent) {
      res.status(500).json({ message: "Webhook processing failed." })
    }
  }
}

async function orderOfRecord(scope: any, orderId: string) {
  try {
    const query = scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "display_id", "email"],
      filters: { id: orderId },
    })
    return (data as any[])[0] ?? null
  } catch {
    return null
  }
}
