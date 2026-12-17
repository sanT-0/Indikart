import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { formatCurrency, formatDate } from '@indikart/ui/utils'
import { getAccount, getBuyerToken, storeFetch } from '@/lib/auth'
import { getLocale } from '@/lib/i18n/server'
import { ReorderButton } from '@/components/reorder-button'

export const metadata = { title: 'My orders' }

type BuyerOrder = {
  id: string
  display_id: number
  status: string
  created_at: string
  currency_code: string
  total: number
  destination_country_code: string | null
  display_currency_code: string
  reviewable?: boolean
  items: {
    id?: string
    title: string
    handle: string | null
    variant_id: string | null
    variant_title: string | null
    quantity: number
    unit_price: number
    total: number
  }[]
}

export default async function AccountOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ rfq_converted?: string }>
}) {
  const account = await getAccount()
  if (!account) return null
  const token = await getBuyerToken()
  const locale = await getLocale()
  const { rfq_converted: rfqConverted } = await searchParams
  const orders: BuyerOrder[] =
    token ? ((await storeFetch('/store/account/orders', {}, token)).body?.orders ?? []) : []

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Order history</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Invoices and one-click reorder for orders placed with {account.customer.email}.
        </p>
      </div>

      {rfqConverted && (
        <p className="rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-4 text-sm" role="status">
          Quotation accepted — order #{rfqConverted} was created with the quoted prices and terms
          frozen. Indikartz will contact you for payment.
        </p>
      )}

      {orders.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No orders yet.{' '}
          <Link href="/products" className="text-saffron-400 underline">
            Browse the catalogue
          </Link>
          .
        </p>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">Order #{order.display_id}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(order.created_at, locale)}
                    {order.destination_country_code ? ` · ship to ${order.destination_country_code}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>
                    {order.status}
                  </Badge>
                  <a
                    href={`/api/order-documents?id=${encodeURIComponent(order.id)}&email=${encodeURIComponent(account.customer.email)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-brand-600 underline"
                  >
                    Invoice PDF
                  </a>
                  {order.reviewable ? (
                    <Link
                      href={`/account/reviews?order_id=${encodeURIComponent(order.id)}`}
                      className="text-xs font-medium text-saffron-400 underline"
                    >
                      Write a review
                    </Link>
                  ) : null}
                  <ReorderButton items={order.items} />
                </div>
              </div>

              <ul className="mt-4 divide-y divide-border border-t border-border text-sm">
                {order.items.map((item, i) => (
                  <li key={`${order.id}-${i}`} className="flex justify-between gap-3 py-2">
                    <span>
                      {item.handle ? (
                        <Link href={`/products/${item.handle}`} className="hover:text-saffron-400">
                          {item.title}
                        </Link>
                      ) : (
                        item.title
                      )}{' '}
                      × {item.quantity}
                      {item.variant_title ? (
                        <span className="text-muted-foreground"> · {item.variant_title}</span>
                      ) : null}
                    </span>
                    <span className="font-medium">
                      {formatCurrency(item.total / 100, order.currency_code, locale)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between border-t border-border pt-3 text-sm font-semibold">
                <span>Total</span>
                <span>{formatCurrency(order.total / 100, order.currency_code, locale)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
