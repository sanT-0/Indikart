import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Badge } from '@indikart/ui'
import { formatCurrency, formatDate } from '@indikart/ui/utils'
import { getBuyerToken, storeFetch } from '@/lib/auth'
import { getLocale } from '@/lib/i18n/server'
import { quoteMoney, rfqBadgeVariant } from '@/lib/rfq-format'
import { QuoteActions } from '@/components/quote-actions'

export const metadata = { title: 'Quotation request' }

const EVENT_LABELS: Record<string, string> = {
  rfq_submitted: 'Request submitted',
  rfq_assigned: 'Assigned to seller / operator',
  quote_created: 'Quotation submitted',
  quote_revised: 'Revised quotation submitted',
  quote_accepted: 'Quotation accepted',
  quote_rejected: 'Quotation declined',
  quote_expired: 'Quotation expired',
  rfq_expired: 'Request expired',
  rfq_converted: 'Converted to order',
  rfq_override: 'Status changed by Indikartz',
}

function bytesLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
  return `${bytes} B`
}

export default async function AccountRfqDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const token = await getBuyerToken()
  if (!token) return null
  const locale = await getLocale()
  const result = await storeFetch(`/store/account/rfqs/${encodeURIComponent(id)}`, {}, token)
  if (!result.ok || !result.body?.rfq) notFound()

  const { rfq, items, quotations, events, attachments } = result.body
  const address = rfq.shipping_address ?? {}
  const activeQuote = quotations.find(
    (q: any) => q.status === 'submitted' && !q.expired
  )

  const lineMoney = (minorInr: number, quote: any) =>
    formatCurrency(
      Number(minorInr || 0) / (Number(quote.fx_rate_to_inr) || 1) / 100,
      quote.display_currency || 'INR',
      locale
    )

  return (
    <section className="space-y-6">
      <div>
        <Link href="/account/rfqs" className="text-xs text-muted-foreground hover:text-foreground">
          ← Quotation requests
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">{rfq.number}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Requested {formatDate(rfq.created_at, locale)} · ship to {rfq.destination_country}
              {rfq.incoterms ? ` · ${rfq.incoterms}` : ''}
              {rfq.assigned_vendor_name ? ` · seller ${rfq.assigned_vendor_name}` : ''}
            </p>
          </div>
          <Badge variant={rfqBadgeVariant(rfq.status)}>{rfq.status}</Badge>
        </div>
        {rfq.converted_order_id && (
          <p className="mt-3 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm">
            This quotation was accepted and converted to order #
            {rfq.converted_order_display_id ?? '—'}.{' '}
            <Link href="/account/orders" className="underline">
              View your orders
            </Link>
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Requested items</h3>
          <ul className="mt-3 divide-y divide-border text-sm">
            {items.map((item: any) => (
              <li key={item.id} className="flex justify-between gap-3 py-2">
                <span>
                  {item.title}
                  {item.vendor_name ? (
                    <span className="block text-xs text-muted-foreground">{item.vendor_name}</span>
                  ) : null}
                </span>
                <span className="whitespace-nowrap font-medium">
                  {item.quantity} {item.unit_code}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Delivery &amp; buyer details</h3>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Company</dt>
              <dd className="text-right">{rfq.company_name ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Contact</dt>
              <dd className="text-right">
                {rfq.contact_name ?? '—'} · {rfq.contact_email}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Destination</dt>
              <dd className="text-right">
                {[address.address_1, address.city, address.postal_code, rfq.destination_country]
                  .filter(Boolean)
                  .join(', ')}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Buyer type</dt>
              <dd className="text-right capitalize">{rfq.buyer_type}</dd>
            </div>
            {rfq.notes && (
              <div className="border-t border-border pt-2">
                <dt className="text-muted-foreground">Notes</dt>
                <dd className="mt-1 whitespace-pre-wrap">{rfq.notes}</dd>
              </div>
            )}
          </dl>
          {attachments.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Attachments
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {attachments.map((a: any) => (
                  <li key={a.id}>
                    <a
                      href={`/api/rfqs/${rfq.id}/attachments/${a.id}`}
                      className="text-saffron-400 underline"
                    >
                      {a.file_name}
                    </a>{' '}
                    <span className="text-xs text-muted-foreground">
                      ({bytesLabel(Number(a.byte_size) || 0)})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-display text-xl font-bold">Quotations</h3>
        {quotations.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            The seller has not quoted yet. You&apos;ll get an email when a quotation arrives.
          </p>
        ) : (
          [...quotations]
            .sort((a: any, b: any) => Number(b.version) - Number(a.version))
            .map((quote: any) => {
              const isActive = activeQuote?.id === quote.id
              return (
                <article
                  key={quote.id}
                  className={`rounded-2xl border bg-card p-5 ${
                    isActive ? 'border-saffron-400/60' : 'border-border'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        Version {quote.version}{' '}
                        {quote.vendor_name ? (
                          <span className="font-normal text-muted-foreground">
                            from {quote.vendor_name}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Submitted {formatDate(quote.created_at, locale)}
                        {quote.created_by_type === 'admin' ? ' by Indikartz on behalf of seller' : ''}
                        {' · '}valid until {formatDate(quote.valid_until, locale)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          quote.status === 'accepted'
                            ? 'success'
                            : quote.expired || quote.status === 'expired'
                              ? 'error'
                              : quote.status === 'submitted'
                                ? 'warning'
                                : 'secondary'
                        }
                      >
                        {quote.expired && quote.status === 'submitted' ? 'expired' : quote.status}
                      </Badge>
                      <span className="font-display text-lg font-bold">
                        {quoteMoney(quote, locale)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-sm">
                      <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="py-2 font-medium">Item</th>
                          <th className="py-2 text-right font-medium">Qty</th>
                          <th className="py-2 text-right font-medium">Unit price</th>
                          <th className="py-2 text-right font-medium">Line total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {quote.items.map((qi: any) => (
                          <tr key={qi.id}>
                            <td className="py-2">
                              {qi.title}
                              {qi.lead_time_days != null ? (
                                <span className="block text-xs text-muted-foreground">
                                  Lead time {qi.lead_time_days} days
                                </span>
                              ) : null}
                            </td>
                            <td className="py-2 text-right">{qi.quantity}</td>
                            <td className="py-2 text-right">{lineMoney(Number(qi.unit_price), quote)}</td>
                            <td className="py-2 text-right font-medium">
                              {lineMoney(Number(qi.line_total), quote)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <dl className="mt-4 grid gap-1.5 border-t border-border pt-3 text-sm sm:grid-cols-2">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Products</dt>
                      <dd>{lineMoney(Number(quote.subtotal_inr), quote)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Shipping</dt>
                      <dd>{lineMoney(Number(quote.shipping_inr), quote)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Handling</dt>
                      <dd>{lineMoney(Number(quote.handling_inr), quote)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Duty</dt>
                      <dd>{lineMoney(Number(quote.duty_inr), quote)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Tax</dt>
                      <dd>{lineMoney(Number(quote.tax_inr), quote)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 font-semibold">
                      <dt>Total</dt>
                      <dd>{quoteMoney(quote, locale)}</dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                    {quote.incoterms && <span>Incoterms: {quote.incoterms}</span>}
                    {(quote.delivery_min_days != null || quote.delivery_max_days != null) && (
                      <span>
                        Delivery: {quote.delivery_min_days ?? '?'}–{quote.delivery_max_days ?? '?'} days
                      </span>
                    )}
                    {quote.delivery_text && <span>{quote.delivery_text}</span>}
                  </div>
                  {quote.notes && (
                    <p className="mt-3 rounded-xl bg-muted/40 p-3 text-sm whitespace-pre-wrap">
                      {quote.notes}
                    </p>
                  )}
                  {quote.terms && (
                    <p className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap">
                      Terms: {quote.terms}
                    </p>
                  )}
                  {quote.status === 'rejected' && quote.rejection_reason && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Declined: {quote.rejection_reason}
                    </p>
                  )}

                  {isActive && (
                    <QuoteActions rfqId={rfq.id} quotationId={quote.id} version={quote.version} />
                  )}
                </article>
              )
            })
        )}
      </div>

      {events.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">History</h3>
          <ol className="mt-3 space-y-2 text-sm">
            {events.map((event: any) => (
              <li key={event.id} className="flex flex-wrap justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                <span>
                  {EVENT_LABELS[event.event] ?? event.event}
                  {event.note ? (
                    <span className="block text-xs text-muted-foreground">{event.note}</span>
                  ) : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(event.created_at, locale)} · {event.actor_email ?? event.actor_type}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
