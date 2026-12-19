import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../../lib/admin"
import { dispatchNotificationOutbox } from "../../../../../lib/notification-dispatcher"

// Retry one failed (or stuck queued) notification row through the mailer.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const rfqService = req.scope.resolve("rfq") as any
  const row = (await rfqService.listNotificationOutboxes({ id: req.params.id })) as any[]
  if (!row.length) {
    res.status(404).json({ message: "Notification not found." })
    return
  }
  if (!["failed", "queued"].includes(row[0].status)) {
    res.status(409).json({ message: `Only failed or queued notifications can be retried (status: ${row[0].status}).` })
    return
  }

  // Requeue then dispatch just this row so the result is immediate.
  await rfqService.updateNotificationOutboxes({ id: row[0].id, status: "queued", error: null })
  const result = await dispatchNotificationOutbox(req.scope, { onlyIds: [row[0].id] })
  res.json({ notification_id: row[0].id, ...result })
}
