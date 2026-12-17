import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../lib/admin"
import { reviewAggregate } from "../../../lib/reviews"

// Review moderation queue: pending first, then newest. Status filter optional.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops"]))) return

  const catalog = req.scope.resolve("catalog_extension") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const filters: Record<string, unknown> = {}
  const status = String(req.query.status ?? "").trim()
  if (status) filters.status = status

  const rows = (await catalog.listProductReviews(
    filters,
    { order: { created_at: "DESC" }, take: Math.min(Number(req.query.limit) || 100, 200) }
  )) as any[]

  // Hydrate product titles + vendor names for the queue view.
  const productIds = [...new Set(rows.map((row) => String(row.product_id)))]
  const titles = new Map<string, string>()
  if (productIds.length) {
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle", "vendor.id", "vendor.company_name"],
      filters: { id: { $in: productIds } },
    })
    for (const product of data as any[]) {
      titles.set(product.id, String(product.title ?? product.id))
    }
  }

  const counts = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1
    return acc
  }, {})

  res.json({
    reviews: rows.map((row) => ({
      ...row,
      rating: Number(row.rating),
      product_title: titles.get(String(row.product_id)) ?? row.product_id,
    })),
    counts,
  })
}
