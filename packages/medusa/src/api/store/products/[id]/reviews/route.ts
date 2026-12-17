import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { reviewAggregate } from "../../../../../lib/reviews"

// Public published reviews + aggregate for the PDP (store publishable-key
// middleware applies). Pending/rejected reviews are never exposed here.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const catalog = req.scope.resolve("catalog_extension") as any
  const rows = (await catalog.listProductReviews(
    { product_id: req.params.id, status: "published" },
    { order: { created_at: "DESC" }, take: 100 }
  )) as any[]

  const aggregate = reviewAggregate(rows.map((row) => ({ rating: Number(row.rating) })))
  res.json({
    product_id: req.params.id,
    reviews: rows.map((row) => ({
      id: row.id,
      rating: Number(row.rating),
      title: row.title,
      body: row.body,
      customer_label: maskEmail(String(row.customer_email ?? "")),
      created_at: row.created_at,
    })),
    aggregate,
  })
}

// Show first name initial + domain, never the full email.
function maskEmail(email: string): string {
  const [name, domain] = email.split("@")
  if (!name || !domain) return "Verified buyer"
  return `${name.slice(0, 1)}***@${domain}`
}
