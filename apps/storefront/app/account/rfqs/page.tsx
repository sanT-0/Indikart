import Link from 'next/link'
import { Badge, Button } from '@indikart/ui'
import { formatDate } from '@indikart/ui/utils'
import { getBuyerToken, storeFetch } from '@/lib/auth'
import { getLocale } from '@/lib/i18n/server'
import { quoteMoney, rfqBadgeVariant } from '@/lib/rfq-format'

export const metadata = { title: 'Quotation requests' }

type RfqSummary = {
  id: string
  number: string
  status: string
  created_at: string
  destination_country: string
  target_currency: string
  incoterms: string | null
  converted_order_id: string | null
  item_count: number
  items: { title: string; quantity: number; unit_code: string }[]
  latest_quotation: {
    id: string
    version: number
    status: string
    total_inr: number
    display_currency: string
    fx_rate_to_inr: number
    valid_until: string
  } | null
}

export default async function AccountRfqsPage() {
  const token = await getBuyerToken()
  const locale = await getLocale()
  const result = token ? await storeFetch('/store/account/rfqs', {}, token) : null
  const rfqs: RfqSummary[] = result?.ok ? result.body?.rfqs ?? [] : []

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Quotation requests</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track quote versions from sellers, accept the best offer, and turn it into an order with
            frozen terms.
          </p>
        </div>
        <Button asChild variant="gold" className="rounded-full">
          <Link href="/account/rfqs/new">New quotation request</Link>
        </Button>
      </div>

      {!result?.ok && (
        <p className="rounded-2xl border border-red-300/40 bg-red-500/10 p-4 text-sm text-red-500" role="alert">
          Could not load your quotation requests. Please refresh or sign in again.
        </p>
      )}

      {result?.ok && rfqs.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No quotation requests yet.{' '}
          <Link href="/products" className="text-saffron-400 underline">
            Browse the catalogue
          </Link>{' '}
          or{' '}
          <Link href="/account/rfqs/new" className="text-saffron-400 underline">
            request a quote
          </Link>
          .
        </p>
      ) : (
        <ul className="space-y-4">
          {rfqs.map((rfq) => (
            <li key={rfq.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/account/rfqs/${rfq.id}`}
                    className="font-display text-base font-bold hover:text-saffron-400"
                  >
                    {rfq.number}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(rfq.created_at, locale)} · ship to {rfq.destination_country}
                    {rfq.incoterms ? ` · ${rfq.incoterms}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={rfqBadgeVariant(rfq.status)}>{rfq.status}</Badge>
                  <Link
                    href={`/account/rfqs/${rfq.id}`}
                    className="text-xs font-medium text-saffron-400 underline"
                  >
                    View details
                  </Link>
                </div>
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                {rfq.items.map((i) => `${i.title} × ${i.quantity} ${i.unit_code}`).join(' · ')}
              </p>

              {rfq.latest_quotation && (
                <p className="mt-2 text-sm">
                  Latest quote v{rfq.latest_quotation.version} ·{' '}
                  <span className="font-semibold">
                    {quoteMoney(rfq.latest_quotation, locale)}
                  </span>{' '}
                  <span className="text-xs text-muted-foreground">
                    ({rfq.latest_quotation.status}, valid until{' '}
                    {formatDate(rfq.latest_quotation.valid_until, locale)})
                  </span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
