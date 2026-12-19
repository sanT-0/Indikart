import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { captureOrderSnapshots } from "../lib/order-snapshots"
import { bigFields, isAwaitingStripePayment, queueOrderNotification } from "../lib/business-models"

// Captures immutable finance/FX/line/status snapshots whenever an order is placed,
// and queues the buyer's order-confirmation email (Phase 7 outbox).
export default async function orderPlacedHandler({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const orderId = event.data?.id
  if (!orderId) return
  try {
    await captureOrderSnapshots(container, orderId)
  } catch (error: any) {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    logger.error(`[order-snapshots] order ${orderId}: ${error?.message ?? error}`)
  }
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "display_id", "email", "currency_code", "total", "metadata"],
      filters: { id: orderId },
    })
    const order = (data as any[])[0]

    // Phase 7 payment records: one row per payment on the order. Orders link
    // to payment collections through the order_payment_collection graph
    // entity (same pattern core-flows use). Idempotent per payment id.
    if (order) {
      const { data: links } = await query.graph({
        entity: "order_payment_collection",
        fields: ["payment_collection_id"],
        filters: { order_id: orderId },
      })
      const collectionIds = (links as any[]).map((link) => link.payment_collection_id)
      if (collectionIds.length) {
        const { data: collections } = await query.graph({
          entity: "payment_collection",
          fields: ["id", "payments.id", "payments.provider_id", "payments.amount", "payments.currency_code", "payments.captured_at"],
          filters: { id: collectionIds },
        })
        const ext = container.resolve("order_extension") as any
        const isCheckoutPayment = (row: any) =>
          (row.provider === "stripe" && row.raw_payload?.source === "checkout_stripe") ||
          (row.provider === "razorpay" && row.raw_payload?.source === "checkout_razorpay")
        const orderRecords = (await ext.listPaymentRecords({ order_id: orderId })) as any[]
        const checkoutRecord = orderRecords.find(isCheckoutPayment)
        for (const collection of collections as any[]) {
          for (const payment of (collection.payments ?? []) as any[]) {
            if (checkoutRecord) continue
            const existing = orderRecords.filter(
              (row) => row.order_id === orderId && row.provider_reference === String(payment.id)
            )
            if (existing.length) continue
            const providerId = String(payment.provider_id ?? "manual")
            // Medusa's built-in dev provider is pp_system_default; everything
            // else (pp_stripe_stripe, pp_razorpay_*) keeps its real provider id.
            const provider =
              providerId === "pp_system_default" || providerId.includes("manual") ? "manual" : providerId
            // The manual/COD dev providers authorize but never capture online
            // (captured_at stays null even for completed dev orders), so they
            // record as pending — funds settle outside the platform capture
            // flow. Webhook providers move records through captured/failed.
            const status = payment.captured_at
              ? "captured"
              : provider === "manual" || provider === "cod"
                ? "pending"
                : "requires_payment"
            const created = await ext.createPaymentRecords({
              order_id: orderId,
              provider,
              provider_reference: String(payment.id),
              ...bigFields("amount", Number(payment.amount ?? order.total ?? 0)),
              currency_code: payment.currency_code ?? order.currency_code ?? "inr",
              status,
              captured_at: payment.captured_at ?? null,
              raw_payload: { source: "order.placed", payment_id: payment.id } as any,
            })
            // Closing race with /store/checkout/stripe or /store/checkout/razorpay:
            // if the paid-checkout record appeared while we created this
            // placeholder, drop ours.
            const after = (await ext.listPaymentRecords({ order_id: orderId })) as any[]
            const checkoutRecordAfter = after.find(isCheckoutPayment)
            if (checkoutRecordAfter && created?.id && created.id !== checkoutRecordAfter.id) {
              await ext.deletePaymentRecords([created.id])
            }
          }
        }
      }
    }

    if (order?.email) {
      // Prepaid checkout orders (Stripe/Razorpay) are confirmed only when the
      // provider capture is recorded.
      const awaitingPayment = await isAwaitingStripePayment(container, orderId, order.metadata)
      if (!awaitingPayment) {
        await queueOrderNotification(container, {
          template: "order.confirmed",
          recipient_type: "buyer",
          recipient_email: order.email,
          subject: `Order #${order.display_id ?? order.id} confirmed`,
          payload: {
            order_id: order.id,
            display_id: order.display_id,
            currency_code: order.currency_code,
            total: order.total,
          },
          entity_type: "order",
          entity_id: orderId,
        })
      }
    }
  } catch (error: any) {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    logger.error(`[order-confirmed-email] order ${orderId}: ${error?.message ?? error}`)
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
