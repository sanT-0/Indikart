import { Star } from 'lucide-react'
import { fetchProductReviews } from '@/lib/reviews'

// PDP review section: aggregate + published reviews. Renders nothing when the
// product has no published reviews (keeps the PDP clean pre-launch).
export async function ProductReviews({ productId }: { productId?: string }) {
  if (!productId) return null
  const data = await fetchProductReviews(productId)
  if (!data || data.aggregate.count === 0) return null

  const { aggregate, reviews } = data
  return (
    <section className="mt-12 rounded-3xl border border-border bg-card p-6 sm:p-8" aria-label="Buyer reviews">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold tracking-tight">Buyer reviews</h2>
        <span className="inline-flex items-center gap-1.5 text-sm">
          <Star className="h-4 w-4 fill-saffron-400 text-saffron-400" aria-hidden />
          <strong>{aggregate.average?.toFixed(1)}</strong>
          <span className="text-muted-foreground">
            ({aggregate.count} review{aggregate.count === 1 ? '' : 's'})
          </span>
        </span>
      </div>

      <div className="mt-4 grid gap-1.5 sm:grid-cols-5" aria-label="Rating distribution">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = aggregate.distribution?.[star] ?? 0
          const pct = aggregate.count ? Math.round((count / aggregate.count) * 100) : 0
          return (
            <div key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-3 text-right">{star}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-saffron-400" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-6">{count}</span>
            </div>
          )
        })}
      </div>

      <div className="mt-6 space-y-4">
        {reviews.map((review) => (
          <article key={review.id} className="rounded-2xl border border-border bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-0.5" aria-label={`${review.rating} out of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-saffron-400 text-saffron-400' : 'text-muted'}`}
                    aria-hidden
                  />
                ))}
              </span>
              <span className="text-xs text-muted-foreground">
                {review.customer_label} ·{' '}
                {new Date(review.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
            {review.title ? <p className="mt-2 text-sm font-semibold">{review.title}</p> : null}
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {review.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}
