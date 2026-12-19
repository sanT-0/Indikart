import Link from 'next/link'
import { getAccount, getBuyerToken, storeFetch } from '@/lib/auth'

export const metadata = { title: 'Write a review' }

type ReviewableItem = {
  id: string
  title: string
  handle: string | null
  product_id: string
  quantity: number
}

type ReviewableOrder = {
  id: string
  display_id: number
  status: string
  created_at: string
  reviewable: boolean
  items: ReviewableItem[]
}

export default async function AccountReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{
    order_id?: string
    product_id?: string
    item_id?: string
    error?: string
    submitted?: string
  }>
}) {
  const account = await getAccount()
  if (!account) return null
  const token = await getBuyerToken()
  const { order_id: orderId, product_id: productId, item_id: itemId, error, submitted } = await searchParams

  const orders: ReviewableOrder[] = token
    ? ((await storeFetch('/store/account/orders', {}, token)).body?.orders ?? [])
    : []
  const reviewableOrders = orders.filter((o) => o.reviewable)

  // When the visitor arrived with order+product params, show the form for
  // that item; otherwise show the picker of reviewable order items.
  const selected =
    orderId && productId
      ? reviewableOrders.find((o) => o.id === orderId)?.items.find((i) => i.product_id === productId) ?? null
      : null

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Write a review</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Reviews open once your order is delivered. Our team moderates every review before it
          appears on the product page.
        </p>
      </div>

      {submitted ? (
        <p className="rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-4 text-sm" role="status">
          Thank you! Your review was submitted and is pending moderation. It will appear on the
          product page once approved.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-2xl border border-red-300/40 bg-red-500/10 p-4 text-sm text-red-200" role="alert">
          {error}
        </p>
      ) : null}

      {selected && orderId && productId ? (
        <form action="/api/reviews" method="post" className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <input type="hidden" name="order_id" value={orderId} />
          <input type="hidden" name="product_id" value={productId} />
          <input type="hidden" name="order_line_item_id" value={itemId ?? selected.id} />
          <div>
            <p className="text-sm font-semibold">{selected.title}</p>
            <p className="text-xs text-muted-foreground">Order #{orderId.slice(-6)}</p>
          </div>
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Rating
            </span>
            <select name="rating" required defaultValue="5" className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
              <option value="5">5 — Excellent</option>
              <option value="4">4 — Good</option>
              <option value="3">3 — Average</option>
              <option value="2">2 — Poor</option>
              <option value="1">1 — Bad</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Title (optional)
            </span>
            <input name="title" maxLength={120} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="Sums it up in a few words" />
          </label>
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Your review
            </span>
            <textarea name="body" required minLength={5} maxLength={3000} rows={5} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="What did you think of the product, quality and delivery?" />
          </label>
          <div className="flex items-center gap-3">
            <button className="rounded-lg bg-saffron-500 px-4 py-2 text-sm font-semibold text-obsidian-950 hover:bg-saffron-400">
              Submit review
            </button>
            <Link href="/account/reviews" className="text-sm text-muted-foreground hover:text-foreground">
              Cancel
            </Link>
          </div>
        </form>
      ) : reviewableOrders.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No delivered orders to review yet. Once an order is delivered, its items appear here.
        </p>
      ) : (
        <div className="space-y-4">
          {reviewableOrders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-border bg-card p-5">
              <p className="text-sm font-semibold">
                Order #{order.display_id}{' '}
                <span className="font-normal text-muted-foreground">
                  · {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </p>
              <ul className="mt-3 space-y-2">
                {order.items.map((item) => {
                  const params = new URLSearchParams({
                    order_id: order.id,
                    product_id: item.product_id,
                    item_id: item.id,
                  })
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2">
                      <span className="text-sm">
                        {item.title} <span className="text-xs text-muted-foreground">× {item.quantity}</span>
                      </span>
                      <Link
                        href={`/account/reviews?${params.toString()}`}
                        className="shrink-0 rounded-lg border border-border px-3 py-1 text-xs font-medium hover:border-saffron-400"
                      >
                        Review
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
