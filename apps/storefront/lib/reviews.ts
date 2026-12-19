// Published product reviews for the PDP (Phase 8). Returns null when the
// backend is unreachable so the PDP simply renders no review section.

export type ProductReviewRow = {
  id: string
  rating: number
  title: string | null
  body: string
  customer_label: string
  created_at: string
}

export type ProductReviewSummary = {
  product_id: string
  reviews: ProductReviewRow[]
  aggregate: {
    count: number
    average: number | null
    distribution: Record<number, number>
  }
}

export async function fetchProductReviews(productId: string): Promise<ProductReviewSummary | null> {
  const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!base || !key || !productId) return null
  try {
    const res = await fetch(
      `${base.replace(/\/$/, '')}/store/products/${encodeURIComponent(productId)}/reviews`,
      { headers: { 'x-publishable-api-key': key }, next: { revalidate: 120 } }
    )
    if (!res.ok) return null
    const json = await res.json()
    if (!Array.isArray(json.reviews)) return null
    return json as ProductReviewSummary
  } catch {
    return null
  }
}
