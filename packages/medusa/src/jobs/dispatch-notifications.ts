import type { MedusaContainer } from "@medusajs/framework/types"
import { dispatchNotificationOutbox } from "../lib/notification-dispatcher"

// Hourly sweep that drains queued notification_outbox rows through the
// configured mailer (log driver in dev, Resend with RESEND_API_KEY).
export default async function dispatchNotificationsJob(container: MedusaContainer) {
  const scope = container as any
  const result = await dispatchNotificationOutbox(scope, { limit: 100 })
  if (result.dispatched) {
    const logger = container.resolve("logger") as any
    logger.info(
      `[notifications] dispatched=${result.sent} failed=${result.failed} mailer=${result.mailer}`
    )
  }
}

export const config = {
  name: "dispatch-notifications",
  schedule: "*/15 * * * *",
}
