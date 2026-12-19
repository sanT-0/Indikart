import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { getVendorRfq } from '@/lib/api'
import { getVendorToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'RFQ detail' }

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const btn = 'rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700'

const OPEN_STATUSES = ['submitted', 'in_review', 'quoted', 'negotiating']

function inputDate(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 16)
}

// Quote validity default: 14 days from now, computed server-side per request.
function defaultValidUntilValue(iso?: string | null): string {
  const value = inputDate(iso)
  if (value) return value
  return new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 16)
}

export default async function RfqDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const { id } = await params
  const { saved, error } = await searchParams
  const token = await getVendorToken()
  const detail = token ? await getVendorRfq(token, id) : null

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link href="/rfqs" className="text-sm font-medium text-brand-600 hover:underline">
          ← RFQ inbox
        </Link>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load this RFQ. It may not include your products.
        </p>
      </div>
    )
  }

  const { rfq, items, quotations, events, attachments } = detail
  const sortedQuotes = [...quotations].sort((a, b) => Number(b.version) - Number(a.version))
  const latest = sortedQuotes[0] ?? null
  const canQuote = OPEN_STATUSES.includes(rfq.status)
  const address = rfq.shipping_address ?? {}
  const quoteItems = new Map(
    (latest?.items ?? []).map((item) => [item.rfq_item_id ?? '', item])
  )
  const defaultValidUntil = defaultValidUntilValue(latest?.valid_until)
  const rupees = (minor: number | string | null | undefined) =>
    Math.max(0, Math.round(Number(minor ?? 0))) / 100

  return (
    <div className="space-y-6">
      <div>
        <Link href="/rfqs" className="text-sm font-medium text-brand-600 hover:underline">
          ← RFQ inbox
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{rfq.number}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Requested {date(rfq.created_at)} · ship to {rfq.destination_country}
              {rfq.incoterms ? ` · ${rfq.incoterms}` : ''}
            </p>
          </div>
          <Badge variant={canQuote ? 'warning' : 'secondary'}>{rfq.status}</Badge>
        </div>
      </div>

      {saved && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Quotation v{saved} sent to the buyer.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      )}
      {rfq.converted_order_id && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Converted to order #{rfq.converted_order_display_id ?? '—'}.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Buyer &amp; delivery</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Buyer</dt>
              <dd className="text-right">{rfq.company_name ?? rfq.contact_name ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Contact</dt>
              <dd className="text-right">
                {rfq.contact_name ?? '—'} · {rfq.contact_email}
                {rfq.contact_phone ? ` · ${rfq.contact_phone}` : ''}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Destination</dt>
              <dd className="text-right">
                {[address.address_1, address.city ?? rfq.destination_city, address.postal_code ?? rfq.destination_postal_code, rfq.destination_country]
                  .filter(Boolean)
                  .join(', ')}
              </dd>
            </div>
            {rfq.notes && (
              <div className="border-t border-border pt-2">
                <dt className="text-muted-foreground">Buyer notes</dt>
                <dd className="mt-1 whitespace-pre-wrap">{rfq.notes}</dd>
              </div>
            )}
          </dl>
          {attachments.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Buyer attachments
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {attachments.map((a) => (
                  <li key={a.id}>
                    <a href={`/api/rfqs/${rfq.id}/attachments/${a.id}`} className="text-brand-600 underline">
                      {a.file_name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Requested items</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {items.map((item) => (
              <li key={item.id} className="py-2">
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{item.title}</span>
                  <span className="whitespace-nowrap">
                    {item.quantity} {item.unit_code}
                  </span>
                </div>
                {item.notes && <p className="mt-1 text-xs text-muted-foreground">{item.notes}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {sortedQuotes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Your quotation history</h2>
          {sortedQuotes.map((quote) => (
            <article key={quote.id} className="rounded-2xl border border-border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    Version {quote.version}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {date(quote.created_at)} · valid until {date(quote.valid_until)}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {quote.expired && quote.status === 'submitted' ? 'expired' : quote.status}
                    {quote.incoterms ? ` · ${quote.incoterms}` : ''}
                  </p>
                </div>
                <p className="font-semibold">{money(quote.total_inr, 'inr')}</p>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {quote.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span>
                      {item.title} × {item.quantity}
                    </span>
                    <span>
                      {money(item.unit_price, 'inr')} each
                      {item.lead_time_days != null ? ` · ${item.lead_time_days}d lead` : ''}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                Shipping {money(quote.shipping_inr, 'inr')} · Handling {money(quote.handling_inr, 'inr')} ·
                Duty {money(quote.duty_inr, 'inr')} · Tax {money(quote.tax_inr, 'inr')}
              </p>
              {quote.terms && (
                <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">Terms: {quote.terms}</p>
              )}
            </article>
          ))}
        </section>
      )}

      {canQuote ? (
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="font-semibold">
            {latest ? `Submit a revised quotation (v${Number(latest.version) + 1})` : 'Create quotation'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Previous versions are kept for the audit trail; only the newest active quote can be accepted.
          </p>
          <form action="/api/rfqs/quotations" method="post" className="mt-5 space-y-5">
            <input type="hidden" name="rfq_id" value={rfq.id} />

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Item prices (INR, ₹ per unit)
              </h3>
              {items.map((item) => {
                const prev = quoteItems.get(item.id)
                return (
                  <div key={item.id} className="rounded-xl border border-border p-4">
                    <p className="font-medium">
                      {item.title}{' '}
                      <span className="text-sm font-normal text-muted-foreground">
                        × {item.quantity} {item.unit_code}
                      </span>
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="text-sm font-medium">
                        Unit price (₹) *
                        <input
                          name={`unit_price_${item.id}`}
                          type="number"
                          min="0.01"
                          step="0.01"
                          required
                          defaultValue={prev ? rupees(prev.unit_price) : ''}
                          className={field}
                        />
                      </label>
                      <label className="text-sm font-medium">
                        Lead time (days)
                        <input
                          name={`lead_time_${item.id}`}
                          type="number"
                          min="0"
                          step="1"
                          defaultValue={prev?.lead_time_days ?? ''}
                          className={field}
                        />
                      </label>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Shipping (₹)
                <input name="shipping_inr" type="number" min="0" step="0.01" defaultValue={latest ? rupees(latest.shipping_inr) : '0'} className={field} />
              </label>
              <label className="text-sm font-medium">
                Handling (₹)
                <input name="handling_inr" type="number" min="0" step="0.01" defaultValue={latest ? rupees(latest.handling_inr) : '0'} className={field} />
              </label>
              <label className="text-sm font-medium">
                Duty estimate (₹)
                <input name="duty_inr" type="number" min="0" step="0.01" defaultValue={latest ? rupees(latest.duty_inr) : '0'} className={field} />
              </label>
              <label className="text-sm font-medium">
                Tax (₹)
                <input name="tax_inr" type="number" min="0" step="0.01" defaultValue={latest ? rupees(latest.tax_inr) : '0'} className={field} />
              </label>
              <label className="text-sm font-medium">
                Quote valid until *
                <input name="valid_until" type="datetime-local" required defaultValue={defaultValidUntil} className={field} />
              </label>
              <label className="text-sm font-medium">
                Incoterms
                <select name="incoterms" defaultValue={latest?.incoterms ?? rfq.incoterms ?? 'DDP'} className={field}>
                  {['DDP', 'DAP', 'CIF', 'FOB', 'EXW'].map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Delivery min days
                <input name="delivery_min_days" type="number" min="0" step="1" defaultValue={latest?.delivery_min_days ?? ''} className={field} />
              </label>
              <label className="text-sm font-medium">
                Delivery max days
                <input name="delivery_max_days" type="number" min="0" step="1" defaultValue={latest?.delivery_max_days ?? ''} className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Delivery note
                <input name="delivery_text" defaultValue={latest?.delivery_text ?? ''} placeholder="e.g. Ships in 2 lots, 10 days apart" className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Notes to buyer
                <textarea name="notes" rows={2} defaultValue={latest?.notes ?? ''} className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Terms (payment, packing, damages…)
                <textarea name="terms" rows={3} defaultValue={latest?.terms ?? ''} className={field} />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="submit" className={btn}>
                {latest ? 'Send revised quotation' : 'Send quotation'}
              </button>
              <Link href="/rfqs" className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground">
                Back to inbox
              </Link>
            </div>
          </form>
        </section>
      ) : (
        <p className="rounded-xl border border-border bg-white p-4 text-sm text-muted-foreground">
          This RFQ is {rfq.status}; no further quotations can be submitted.
        </p>
      )}

      {events.length > 0 && (
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">History</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {events.map((event) => (
              <li key={event.id} className="flex flex-wrap justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                <span>
                  {event.event.replace(/_/g, ' ')}
                  {event.note ? <span className="block text-xs text-muted-foreground">{event.note}</span> : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {date(event.created_at)} · {event.actor_email ?? event.actor_type}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
