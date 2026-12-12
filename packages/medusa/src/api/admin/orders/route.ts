import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const status = req.query.status as string | undefined
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)

  const filters: Record<string, any> = {}
  if (status) filters.status = status

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "currency_code",
      "total",
      "email",
      "items.id",
      "items.title",
      "items.quantity",
      "items.total",
    ],
    filters,
  })

  const orders = (data as any[])
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(offset, offset + limit)
    .map((o) => ({
      id: o.id,
      display_id: o.display_id,
      status: o.status,
      created_at: o.created_at,
      currency_code: o.currency_code,
      total: o.total,
      email: o.email,
      items: (o.items ?? []).map((item: any) => ({
        title: item.title,
        quantity: item.quantity,
        total: item.total,
      })),
    }))

  res.json({ orders, count: data.length, offset, limit })
}