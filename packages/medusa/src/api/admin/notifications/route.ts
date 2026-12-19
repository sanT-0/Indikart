import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../lib/admin"
import { dispatchNotificationOutbox } from "../../../lib/notification-dispatcher"

// Notification outbox: list rows (newest first, filter by status) and counts.
// Support can read (ticket context); ops/admin can also dispatch below.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support"]))) return

  const rfqService = req.scope.resolve("rfq") as any
  const status = String(req.query.status ?? "").trim()
  const filters: Record<string, unknown> = {}
  if (status) filters.status = status
  const limit = Math.min(Number(req.query.limit) || 100, 200)

  const [rows, count] = await rfqService.listAndCountNotificationOutboxes(
    filters,
    { take: limit, order: { created_at: "DESC" } }
  )
  const statuses = ["queued", "sent", "failed", "skipped"]
  const pairs = await Promise.all(
    statuses.map(async (value) => {
      const [, total] = await rfqService.listAndCountNotificationOutboxes({ status: value }, { take: 1 })
      return [value, total] as const
    })
  )
  const counts = Object.fromEntries(pairs.filter(([, total]) => total > 0))
  res.json({ notifications: rows, count, counts })
}

// Manual dispatch sweep (the hourly job also runs this). Ops/admin only.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const result = await dispatchNotificationOutbox(req.scope, {
    limit: Number((req.body as any)?.limit) || 50,
  })
  res.json(result)
}
