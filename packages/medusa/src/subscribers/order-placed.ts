import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { captureOrderSnapshots } from "../lib/order-snapshots"

// Captures immutable finance/FX/line/status snapshots whenever an order is placed.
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
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
