import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { parseReviewModeration } from "../../../../../lib/reviews"

// Publish or reject a pending review (audited). Published reviews appear on
// the PDP; the moderation note is stored for the audit trail.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const catalog = req.scope.resolve("catalog_extension") as any
  const rows = (await catalog.listProductReviews({ id: req.params.id })) as any[]
  const review = rows[0]
  if (!review) {
    res.status(404).json({ message: "Review not found." })
    return
  }

  const parsed = parseReviewModeration((req.body ?? {}) as Record<string, unknown>)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }

  const updated = await catalog.updateProductReviews({
    id: review.id,
    status: parsed.status,
    moderated_by: actor.email,
    moderated_at: new Date(),
    moderation_note: parsed.note,
  })

  await writeAudit(req, actor, {
    action: `review.${parsed.status}`,
    entity: "product_review",
    entity_id: review.id,
    details: {
      product_id: review.product_id,
      order_id: review.order_id,
      before: review.status,
      note: parsed.note,
    },
  })
  res.json({ review: { ...updated, rating: Number(updated.rating) } })
}
