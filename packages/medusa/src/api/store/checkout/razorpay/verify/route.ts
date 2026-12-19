import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  notifyOrderPaid,
  queueOrderNotification,
  writeOrderStatus,
} from "../../../../../lib/business-models"
import {
  ProviderNotConfiguredError,
  verifyRazorpayPaymentSignature,
} from "../../../../../lib/payment-providers"

// Verifies the Razorpay Checkout success handler signature
// (HMAC-SHA256 of "<order_id>|<payment_id>") and marks the matching payment
// record captured. The Razorpay webhook is idempotent with this path: whichever
// arrives first settles the order, the other is a no-op.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as Record<string, any>
  const razorpayOrderId = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id.trim() : ""
  const razorpayPaymentId =
    typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id.trim() : ""
  const signature = typeof body.razorpay_signature === "string" ? body.razorpay_signature.trim() : ""
  if (!razorpayOrderId || !razorpayPaymentId || !signature) {
    res.status(400).json({
      message: "razorpay_order_id, razorpay_payment_id and razorpay_signature are required.",
    })
    return
  }

  const keySecret = String(process.env.RAZORPAY_KEY_SECRET ?? "").trim()
  if (!keySecret) {
    res.status(400).json({ message: new ProviderNotConfiguredError("razorpay").message })
    return
  }
  if (!verifyRazorpayPaymentSignature(razorpayOrderId, razorpayPaymentId, signature, keySecret)) {
    res.status(400).json({ message: "Invalid Razorpay payment signature." })
    return
  }

  const ext = req.scope.resolve("order_extension") as any
  const knex = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION) as any

  try {
    const settled = await knex.transaction(async (trx: any) => {
      await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [
        `checkout-razorpay-verify:${razorpayOrderId}`,
      ])

      // Before capture provider_reference holds the Razorpay order id; after
      // capture (or a verify/webhook race) it holds the Razorpay payment id.
      let record: any = null
      for (const ref of Array.from(new Set([razorpayOrderId, razorpayPaymentId]))) {
        const rows =
          ((await ext.listPaymentRecords({ provider: "razorpay", provider_reference: ref })) as any[]) ?? []
        if (rows.length) {
          record = rows[0]
          break
        }
      }
      if (!record) {
        return { error: 404, message: "Payment record not found." }
      }
      const alreadySettled = ["captured", "partially_refunded", "refunded"].includes(
        String(record.status ?? "")
      )
      if (alreadySettled) {
        return { already: true, record }
      }

      await ext.updatePaymentRecords({
        id: record.id,
        status: "captured",
        captured_at: new Date(),
        failure_reason: null,
        provider_reference: razorpayPaymentId,
        raw_payload: {
          ...(record.raw_payload ?? {}),
          source: "checkout_razorpay",
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature_verified: true,
        },
      })
      return {
        already: false,
        record: { ...record, status: "captured", provider_reference: razorpayPaymentId },
      }
    })

    if (settled.error) {
      res.status(settled.error).json({ message: settled.message })
      return
    }
    const record = settled.record
    if (!settled.already) {
      const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "order",
        fields: ["id", "display_id", "email"],
        filters: { id: record.order_id },
      })
      const order = (data as any[])[0] ?? null
      await writeOrderStatus(req.scope, {
        order_id: record.order_id,
        scope: "payment",
        status: "payment_captured",
        note: `razorpay payment captured (${razorpayPaymentId})`,
        changed_by: "checkout",
      })
      if (order?.email) {
        await queueOrderNotification(req.scope, {
          template: "payment.confirmed",
          recipient_type: "buyer",
          recipient_email: order.email,
          subject: `Payment confirmed for order #${order.display_id ?? order.id}`,
          payload: {
            order_id: record.order_id,
            display_id: order.display_id,
            provider: "razorpay",
          },
          entity_type: "order",
          entity_id: record.order_id,
        })
      }
      await notifyOrderPaid(req.scope, record.order_id)
    }
    res.json({
      ok: true,
      status: "captured",
      payment_record_id: record.id,
      order_id: record.order_id,
    })
  } catch (err: any) {
    const message = String(err?.message ?? err)
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as any
    logger.error(`[checkout-razorpay-verify] ${razorpayOrderId}: ${message}`)
    res.status(502).json({ message: "Razorpay payment could not be verified." })
  }
}
