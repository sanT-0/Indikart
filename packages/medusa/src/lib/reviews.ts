// Product review validation (Phase 8). Pure; shared by the store submit
// route and the admin moderation route.

export const REVIEW_STATUSES = ["pending", "published", "rejected"] as const

const clean = (value: unknown, max: number): string => String(value ?? "").trim().slice(0, max)

export function parseReviewInput(
  raw: Record<string, unknown>
):
  | { ok: true; input: { rating: number; title: string | null; body: string; order_line_item_id: string | null } }
  | { ok: false; error: string } {
  const rating = Number(raw.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Rating must be a whole number from 1 to 5." }
  }
  const body = clean(raw.body, 3000)
  if (body.length < 5) return { ok: false, error: "Please write at least 5 characters." }
  const title = clean(raw.title, 120)
  const lineId = clean(raw.order_line_item_id, 80)
  return { ok: true, input: { rating, title: title || null, body, order_line_item_id: lineId || null } }
}

export function parseReviewModeration(
  raw: Record<string, unknown>
): { ok: true; status: "published" | "rejected"; note: string | null } | { ok: false; error: string } {
  const status = String(raw.status ?? "").trim().toLowerCase()
  if (status !== "published" && status !== "rejected") {
    return { ok: false, error: "Moderation status must be published or rejected." }
  }
  const note = clean(raw.note, 500)
  return { ok: true, status, note: note || null }
}

// Aggregate display helpers for the PDP: average rounded to one decimal and
// the star distribution, computed over published reviews only.
export function reviewAggregate(reviews: { rating: number }[]): {
  count: number
  average: number | null
  distribution: Record<number, number>
} {
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const review of reviews) {
    const rating = Math.min(5, Math.max(1, Math.round(Number(review.rating) || 0)))
    distribution[rating] += 1
  }
  const count = reviews.length
  const average = count
    ? Math.round((reviews.reduce((sum, r) => sum + Number(r.rating ?? 0), 0) / count) * 10) / 10
    : null
  return { count, average, distribution }
}
