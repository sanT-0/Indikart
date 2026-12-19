import { Badge } from '@indikart/ui'
import { getAdminReviews } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Reviews' }

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary'> = {
  published: 'success',
  rejected: 'error',
  pending: 'secondary',
}

const stars = (rating: number) => '★'.repeat(Math.max(0, Math.min(5, rating))) + '☆'.repeat(5 - Math.max(0, Math.min(5, rating)))

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; moderated?: string; error?: string }>
}) {
  await requireArea('reviews')
  const token = await requireToken()
  const { status, moderated, error } = await searchParams
  const data = await getAdminReviews(token, status)
  const rows = data?.reviews ?? []
  const counts = data?.counts ?? {}

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Product reviews</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Post-delivery buyer reviews. Pending reviews stay hidden until moderated; published
          reviews appear on the product page with a masked buyer label.
        </p>
      </div>

      {moderated ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Review {moderated}.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {['', 'pending', 'published', 'rejected'].map((value) => (
          <a
            key={value || 'all'}
            href={value ? `/reviews?status=${value}` : '/reviews'}
            className={`rounded-full border px-3 py-1 text-xs ${
              (status ?? '') === value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-border bg-white text-muted-foreground hover:border-brand-300'
            }`}
          >
            {value || 'All'} {counts[value || ''] !== undefined ? `(${counts[value || '']})` : ''}
          </a>
        ))}
      </div>

      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load reviews.
        </p>
      )}

      {data && rows.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No reviews{status ? ` with status "${status}"` : ''} yet. Buyers can review once an
          order containing the product is delivered.
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-3">
          {rows.map((review) => (
            <div key={review.id} className="rounded-2xl border border-border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {review.product_title}{' '}
                    <a href={`/orders`} className="text-xs font-normal text-brand-700 hover:underline">
                      order {review.order_id.slice(-6)}
                    </a>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {review.customer_email} · {date(review.created_at)}
                    {review.moderated_by ? ` · moderated by ${review.moderated_by}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-amber-500" title={`${review.rating}/5`}>
                    {stars(review.rating)}
                  </span>
                  <Badge variant={STATUS_VARIANT[review.status] ?? 'secondary'}>{review.status}</Badge>
                </div>
              </div>
              {review.title ? <p className="mt-2 text-sm font-medium">{review.title}</p> : null}
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/90">{review.body}</p>
              {review.moderation_note ? (
                <p className="mt-2 text-xs text-muted-foreground">Note: {review.moderation_note}</p>
              ) : null}
              {review.status === 'pending' && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <form action="/api/reviews/moderate" method="post" className="flex items-center gap-2">
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="status" value="published" />
                    <input
                      type="text"
                      name="note"
                      maxLength={500}
                      placeholder="Moderation note (optional)"
                      className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
                      Publish
                    </button>
                  </form>
                  <form action="/api/reviews/moderate" method="post" className="flex items-center gap-2">
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <input
                      type="text"
                      name="note"
                      maxLength={500}
                      placeholder="Reason (optional)"
                      className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button className="shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700">
                      Reject
                    </button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
