import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createHash } from "node:crypto"
import {
  normalizeWebhookEvent,
  verifyRazorpaySignature,
  verifyStripeSignature,
} from "../../../../lib/payment-providers"
import {
  notifyOrderPaid,
  numVal,
  paymentStatusAfterRefunds,
  queueOrderNotification,
  queueRefundProcessedNotification,
  settleProcessedRefund,
  writeOrderStatus,
} from "../../../../lib/business-models"

const EVENT_RECLAIM_SQL = `update payment_webhook_event
   set status = 'processed', error = null, processed_at = null, updated_at = now()
 where id = ? and status = 'failed' and deleted_at is null
 returning id`

// Public payment provider webhook endpoint. Security = provider signature over
// the raw body (verified below); idempotency = unique (provider, event_id) row
// in payment_webhook_event. The event row is claimed before side effects so
// concurrent duplicate deliveries are no-ops; a thrown error flips the claim to
// `failed` so provider retries can reclaim and reprocess it.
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
  const knex = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION) as any
  const razorpayEventId =
    provider === "razorpay" ? String(req.headers["x-razorpay-event-id"] ?? "").trim() || undefined : undefined
  const event = normalizeWebhookEvent(provider, payload, { event_id: razorpayEventId })
  const eventId = event.event_id || createHash("sha256").update(raw).digest("hex")

  // Claim the event before any side effect. Duplicate or in-flight deliveries
  // that cannot claim the row are acknowledged with 200.
  let claimRowId: string | null = null
  try {
    const created = await ext.createPaymentWebhookEvents({
      provider,
      event_id: eventId,
      type: event.raw_type ?? event.type,
      payload: payload as any,
      status: "processed",
      error: null,
      processed_at: null,
    })
    claimRowId = created?.id ?? null
  } catch (err: any) {
    const existingRows = ((await ext
      .listPaymentWebhookEvents({ provider, event_id: eventId })
      .catch(() => [])) as any[]) ?? []
    const existing = existingRows[0] ?? null
    if (!existing) throw err
    if (existing.status !== "failed") {
      res.status(200).json({ ok: true, duplicate: true, event_id: eventId })
      return
    }
    // Atomic conditional reclaim: only one concurrent retry can flip failed → processed.
    const reclaimed = await knex.raw(EVENT_RECLAIM_SQL, [existing.id])
    if (!(reclaimed.rows?.length ?? 0)) {
      res.status(200).json({ ok: true, duplicate: true, event_id: eventId })
      return
    }
    claimRowId = existing.id
  }

  const completeEvent = async (
    status: string,
    paymentRecordId?: string | null,
    error?: string | null
  ) => {
    if (!claimRowId) return
    await ext
      .updatePaymentWebhookEvents({
        id: claimRowId,
        status,
        error: error ?? null,
        payment_record_id: paymentRecordId ?? null,
        processed_at: new Date(),
      })
      .catch(() => null)
  }

  if (event.type === "ignored") {
    await completeEvent("ignored")
    res.status(200).json({ ok: true, ignored: true })
    return
  }

  try {
    // Locate the payment record for this provider reference. Refund events
    // carry the refund id as provider_reference and the original payment id as
    // payment_reference (`payment_intent` on Stripe refunds). Razorpay payment
    // events carry the Razorpay order id in payment_reference (the reference
    // stored before capture) and the payment id in provider_reference.
    const lookupRefs = Array.from(
      new Set([event.payment_reference, event.provider_reference].filter((ref): ref is string => Boolean(ref)))
    )
    let record: any = null
    for (const lookupRef of lookupRefs) {
      const records = ((await ext.listPaymentRecords({ provider, provider_reference: lookupRef })) as any[]) ?? []
      if (records.length) {
        record = records[0]
        break
      }
    }

    if (event.type === "payment.captured") {
      if (!record) {
        // Webhook-first flow: no local record yet (e.g. session created on the
        // provider side). Store what we know; ops can reconcile from /payments.
        await completeEvent("processed", null)
        res.status(200).json({ ok: true, matched: false, reason: "no_payment_record" })
        return
      }
      const alreadySettled = ["captured", "partially_refunded", "refunded"].includes(String(record.status ?? ""))
      if (!alreadySettled) {
        await ext.updatePaymentRecords({
          id: record.id,
          status: "captured",
          captured_at: new Date(),
          failure_reason: null,
          provider_reference: event.provider_reference ?? record.provider_reference,
          raw_payload: payload as any,
        })
        const order = await orderOfRecord(req.scope, record.order_id)
        await writeOrderStatus(req.scope, {
          order_id: record.order_id,
          scope: "payment",
          status: "payment_captured",
          note: `${provider} payment captured (${eventId})`,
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
        // Stripe checkout orders defer order confirmation + vendor notifications
        // until the payment actually captures.
        await notifyOrderPaid(req.scope, record.order_id)
      }
      await completeEvent("processed", record.id)
      res.status(200).json({ ok: true, matched: true, payment_record_id: record.id })
      return
    }

    if (event.type === "payment.failed") {
      if (record) {
        const alreadyPaid = ["captured", "partially_refunded", "refunded"].includes(String(record.status ?? ""))
        if (!alreadyPaid) {
          await ext.updatePaymentRecords({
            id: record.id,
            status: "failed",
            failure_reason: `Webhook ${eventId}: payment failed`,
            raw_payload: payload as any,
          })
          const order = await orderOfRecord(req.scope, record.order_id)
          await writeOrderStatus(req.scope, {
            order_id: record.order_id,
            scope: "payment",
            status: "payment_failed",
            note: `${provider} payment failed (${eventId})`,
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
      }
      await completeEvent("processed", record?.id ?? null)
      res.status(200).json({ ok: true, matched: Boolean(record) })
      return
    }

    if (event.type === "refund.pending" || event.type === "refund.failed" || event.type === "refund.processed") {
      // Query by provider_refund_ref directly (indexed) instead of loading the
      // whole refunds table.
      const refundRef = event.provider_reference
      const refundRows = refundRef
        ? ((await ext.listOrderRefunds({ provider_refund_ref: refundRef })) as any[])
        : []

      if (event.type === "refund.pending") {
        for (const refund of refundRows) {
          if (!["processed", "failed", "processing"].includes(String(refund.status ?? ""))) {
            await ext.updateOrderRefunds({
              id: refund.id,
              status: "processing",
              provider,
              provider_refund_ref: refundRef,
            })
          }
        }
        await completeEvent("processed", record?.id ?? null)
        res.status(200).json({ ok: true, refund_status: "pending", refunds_updated: refundRows.length })
        return
      }

      if (event.type === "refund.failed") {
        let failedCount = 0
        for (const refund of refundRows) {
          if (refund.status === "processed" || refund.status === "failed") continue
          await ext.updateOrderRefunds({
            id: refund.id,
            status: "failed",
            provider,
            provider_refund_ref: refundRef,
          })
          failedCount += 1
          await writeOrderStatus(req.scope, {
            order_id: refund.order_id,
            scope: "payment",
            status: "refund_failed",
            note: `${provider} refund failed (${eventId})`,
            changed_by: "webhook",
          })
        }
        await completeEvent("processed", record?.id ?? null)
        res.status(200).json({ ok: true, refund_status: "failed", refunds_updated: failedCount })
        return
      }

      // refund.processed: confirm matching refund rows, then settle ledger/email
      // only for rows that were not already processed (e.g. admin manual path).
      const processedRows: any[] = []
      for (const refund of refundRows) {
        const wasProcessed = refund.status === "processed"
        const updated = wasProcessed
          ? refund
          : await ext.updateOrderRefunds({
              id: refund.id,
              status: "processed",
              processed_at: new Date(),
              provider,
              provider_refund_ref: refundRef,
            })
        processedRows.push(updated)
        if (!wasProcessed) {
          await settleProcessedRefund(req.scope, updated)
          await writeOrderStatus(req.scope, {
            order_id: updated.order_id,
            scope: "payment",
            status: "refund_processed",
            note: `${updated.kind ?? "partial"} refund ${numVal(updated.amount)} processed via ${provider}`,
            changed_by: "webhook",
          })
          await queueRefundProcessedNotification(req.scope, updated)
        }
      }

      if (record) {
        const orderRefunds = ((await ext.listOrderRefunds({ order_id: record.order_id })) as any[]) ?? []
        const localProcessedTotal = orderRefunds
          .filter((row) => row.status === "processed")
          .reduce((sum, row) => sum + numVal(row.amount), 0)
        // External refunds without a local order_refund row still count via event amount.
        const externalAmount = refundRows.length ? 0 : Math.max(0, Number(event.amount ?? 0))
        const refundedTotal = localProcessedTotal + externalAmount
        const nextStatus = paymentStatusAfterRefunds(numVal(record.amount), refundedTotal, record.status)
        if (record.status !== nextStatus) {
          await ext.updatePaymentRecords({ id: record.id, status: nextStatus })
        }
      }
      await completeEvent("processed", record?.id ?? null)
      res.status(200).json({ ok: true, refunds_confirmed: processedRows.length })
      return
    }

    await completeEvent("ignored")
    res.status(200).json({ ok: true, ignored: true })
  } catch (err: any) {
    // Flip the claimed row to failed so provider retries can reclaim it.
    const message = String(err?.message ?? err).slice(0, 500)
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as any
    logger.error(`[payment-webhook] ${provider} ${eventId}: ${message}`)
    if (claimRowId) {
      await knex
        .raw(
          `update payment_webhook_event
              set status = 'failed', error = ?, processed_at = now(), updated_at = now()
            where id = ? and deleted_at is null`,
          [message, claimRowId]
        )
        .catch(() => null)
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
