import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../lib/admin"
import { numVal } from "../../../lib/business-models"

// Payment records with light reconciliation: order total vs captured amount.
// Finance + admin; support cannot mutate payments anywhere in Phase 7.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "finance"]))) return

  const ext = req.scope.resolve("order_extension") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const status = String(req.query.status ?? "").trim()
  const filters: Record<string, unknown> = {}
  if (status) filters.status = status
  const records = (await ext.listPaymentRecords(
    filters,
    { order: { created_at: "DESC" }, take: Math.min(Number(req.query.limit) || 100, 200) }
  )) as any[]

  const orderIds = [...new Set(records.map((r) => r.order_id))]
  const orderTotals = new Map<string, { display_id: number | string; total: number; email: string }>()
  if (orderIds.length) {
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "display_id", "total", "email"],
      filters: { id: { $in: orderIds } },
    })
    for (const order of data as any[]) {
      orderTotals.set(order.id, {
        display_id: order.display_id,
        total: numVal(order.total),
        email: order.email ?? "",
      })
    }
  }

  const rows = records.map((record) => {
    const order = orderTotals.get(record.order_id) ?? null
    const captured = record.status === "captured" ? numVal(record.amount) : 0
    return {
      id: record.id,
      order_id: record.order_id,
      order_display_id: order?.display_id ?? null,
      order_total: order?.total ?? null,
      buyer_email: order?.email ?? null,
      provider: record.provider,
      provider_reference: record.provider_reference,
      amount: numVal(record.amount),
      currency_code: record.currency_code,
      status: record.status,
      failure_reason: record.failure_reason,
      captured_at: record.captured_at,
      created_at: record.created_at,
      reconciled: order ? captured === numVal(order.total) || captured === 0 : null,
    }
  })

  const webhookEvents = (await ext.listPaymentWebhookEvents(
    {},
    { order: { created_at: "DESC" }, take: 20 }
  )) as any[]

  res.json({ payments: rows, recent_webhook_events: webhookEvents })
}
