import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  bigFields,
  notifyOrderPaid,
  numVal,
  writeOrderStatus,
} from "../../../../lib/business-models"
import { getPaymentProvider, ProviderNotConfiguredError } from "../../../../lib/payment-providers"

const TERMINAL_PAYMENT_STATUSES = ["captured", "refunded", "partially_refunded"]

// Starts (or resumes) a Stripe PaymentIntent for an order that was just placed
// via cart completion. The payment_record created by order-placed is reused so
// signed `payment_intent.*` webhooks can match it by PaymentIntent id.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as Record<string, any>
  const orderId = typeof body.order_id === "string" ? body.order_id.trim() : ""
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!orderId) {
    res.status(400).json({ message: "order_id is required." })
    return
  }

  let driver
  try {
    driver = getPaymentProvider("stripe")
  } catch {
    res.status(400).json({ message: "Unknown payment provider 'stripe'." })
    return
  }
  if (!driver.configured) {
    res.status(400).json({ message: new ProviderNotConfiguredError("stripe").message })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "customer_id", "status", "currency_code", "total"],
    filters: { id: orderId },
  })
  const order = (data as any[])[0]
  const actorId = (req as any).auth_context?.actor_id ?? null
  const authorized =
    Boolean(order) &&
    ((actorId && order.customer_id === actorId) ||
      (email && String(order.email ?? "").trim().toLowerCase() === email))
  if (!order || !authorized) {
    res.status(404).json({ message: "Order not found." })
    return
  }
  if (String(order.status ?? "").toLowerCase() === "canceled") {
    res.status(409).json({ message: "This order was canceled." })
    return
  }

  const amount = Math.round(numVal(order.total))
  if (!Number.isFinite(amount) || amount <= 0) {
    res.status(400).json({ message: "Order total is not payable." })
    return
  }
  const currency = String(order.currency_code ?? "inr").toLowerCase()

  const ext = req.scope.resolve("order_extension") as any
  const knex = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION) as any

  try {
    const started = await knex.transaction(async (trx: any) => {
      // Serialize concurrent starts for the same order so only one PaymentIntent
      // and one payment_record can be created; the lock releases on commit.
      await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [`checkout-stripe:${orderId}`])

      const records = ((await ext.listPaymentRecords({ order_id: orderId })) as any[]) ?? []
      // Any provider's completed/refunded payment blocks starting a new charge.
      if (records.some((row) => TERMINAL_PAYMENT_STATUSES.includes(String(row.status ?? "")))) {
        return { error: 409, message: "Payment has already been completed for this order." }
      }

      const existing =
        records
          .filter((row) => row.provider === "stripe")
          .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime())[0] ??
        null

      // Refresh/reload while the element is still awaiting payment: reuse the
      // open PaymentIntent instead of creating an orphaned one on every reload.
      if (
        existing &&
        existing.status === "requires_payment" &&
        existing.client_secret &&
        typeof existing.provider_reference === "string" &&
        existing.provider_reference.startsWith("pi_") &&
        Math.round(numVal(existing.amount)) === amount &&
        String(existing.currency_code ?? "").toLowerCase() === currency
      ) {
        return {
          status: 200,
          payload: {
            payment_record_id: existing.id,
            payment_intent_id: existing.provider_reference,
            client_secret: existing.client_secret,
            amount,
            currency_code: currency,
            status: existing.status,
          },
        }
      }

      const intent = await driver.createIntent({
        order_id: orderId,
        amount,
        currency_code: currency,
        provider: "stripe",
        receipt_email: order.email ?? null,
        idempotency_key: `checkout-stripe:${orderId}:${existing?.id ?? "new"}:${amount}:${currency}`,
        metadata: {
          display_id: String(order.display_id ?? ""),
          payment_record_id: existing?.id ?? "",
        },
      })
      if (!intent.client_secret) {
        return { error: 502, message: "Stripe did not return a client secret." }
      }
      const status = intent.status === "captured" ? "captured" : "requires_payment"
      const payload = {
        source: "checkout_stripe",
        payment_intent_id: intent.provider_reference,
        ...(intent.raw ?? {}),
      }
      // Always create a Stripe row; never mutate another provider's payment record.
      const record = await ext.createPaymentRecords({
        order_id: orderId,
        provider: "stripe",
        provider_reference: intent.provider_reference,
        ...bigFields("amount", amount),
        currency_code: currency,
        status,
        client_secret: intent.client_secret,
        failure_reason: null,
        captured_at: status === "captured" ? new Date() : null,
        raw_payload: payload as any,
      })

      // Closing race with the order-placed subscriber: drop its pending manual
      // placeholder now that the real Stripe record exists.
      const after = (await ext.listPaymentRecords({ order_id: orderId })) as any[]
      const extras = after.filter(
        (row) =>
          row.id !== record?.id &&
          row.provider === "manual" &&
          Boolean(row.raw_payload?.order_id || row.raw_payload?.payment_id) &&
          !row.captured_at
      )
      if (extras.length) {
        await ext.deletePaymentRecords(extras.map((row) => row.id))
      }

      return {
        status: 201,
        capturedNow: status === "captured",
        payload: {
          payment_record_id: record?.id ?? null,
          payment_intent_id: intent.provider_reference,
          client_secret: intent.client_secret,
          amount,
          currency_code: currency,
          status,
        },
      }
    })

    if (started.error) {
      res.status(started.error).json({ message: started.message })
      return
    }
    if (started.capturedNow) {
      await writeOrderStatus(req.scope, {
        order_id: orderId,
        scope: "payment",
        status: "payment_captured",
        note: `stripe payment captured immediately (${started.payload.payment_intent_id})`,
        changed_by: "checkout",
      })
      await notifyOrderPaid(req.scope, orderId)
    }
    res.status(started.status).json(started.payload)
  } catch (err: any) {
    if (err instanceof ProviderNotConfiguredError) {
      res.status(400).json({ message: err.message })
      return
    }
    const message = String(err?.message ?? err)
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as any
    logger.error(`[checkout-stripe] order ${orderId}: ${message}`)
    res.status(502).json({ message: "Stripe payment could not be started." })
  }
}
