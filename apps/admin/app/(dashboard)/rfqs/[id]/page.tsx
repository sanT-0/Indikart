import Link from 'next/link'
import { Badge } from '@indikart/ui'
import {
  getAdminPricing,
  getAdminRfqDetail,
  getAdminRfqOperators,
} from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'RFQ detail' }

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const btn = 'rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700'
const btnGhost = 'rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-muted'
const OVERRIDE_STATUSES = [
  'submitted',
  'in_review',
  'quoted',
  'negotiating',
  'rejected',
  'expired',
  'cancelled',
]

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

function statusVariant(status: string): 'success' | 'warning' | 'error' | 'secondary' {
  if (status === 'converted' || status === 'accepted') return 'success'
  if (status === 'expired' || status === 'rejected' || status === 'cancelled') return 'error'
  if (status === 'quoted' || status === 'negotiating' || status === 'in_review') return 'warning'
  return 'secondary'
}

export default async function AdminRfqDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('rfqs')
  const { id } = await params
  const { saved, error } = await searchParams
  const token = await requireToken()
  const detail = await getAdminRfqDetail(token, id)

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link href="/rfqs" className="text-sm text-brand-600 underline">
          ← RFQ desk
        </Link>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load this RFQ.
        </p>
      </div>
    )
  }

  const canManage = me.role === 'admin' || me.role === 'ops'
  const [pricing, operatorsData] = canManage
    ? await Promise.all([getAdminPricing(token), getAdminRfqOperators(token)])
    : [null, null]
  const vendors = pricing?.vendors ?? []
  const operators = operatorsData?.operators ?? []

  const { rfq, items, quotations, events, attachments } = detail
  const sortedQuotes = [...quotations].sort((a, b) => Number(b.version) - Number(a.version))
  const latest = sortedQuotes[0] ?? null
  const quoteItems = new Map((latest?.items ?? []).map((item) => [item.rfq_item_id ?? '', item]))
  const address = rfq.shipping_address ?? {}
  const canQuote = ['submitted', 'in_review', 'quoted', 'negotiating'].includes(rfq.status)
  const defaultValidUntil = defaultValidUntilValue(latest?.valid_until)
  const rupees = (minor: number | string | null | undefined) =>
    Math.max(0, Math.round(Number(minor ?? 0))) / 100
  const savedMessage =
    saved === 'assigned'
      ? 'Assignment saved.'
      : saved === 'quote'
        ? 'Quotation submitted to the buyer.'
        : saved === 'override'
          ? 'RFQ status updated.'
          : saved
            ? 'Saved.'
            : null

  return (
    <div className="space-y-6">
      <div>
        <Link href="/rfqs" className="text-sm text-brand-600 underline">
          ← RFQ desk
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{rfq.number}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {date(rfq.created_at)} · {rfq.source} · ship to {rfq.destination_country}
              {rfq.incoterms ? ` · ${rfq.incoterms}` : ''}
              {rfq.path_reason ? ` · path: ${rfq.path_reason}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(rfq.status)}>{rfq.status}</Badge>
            {rfq.converted_order_id && (
              <Link
                href={`/orders/${rfq.converted_order_id}`}
                className="text-xs font-medium text-brand-600 underline"
              >
                Order #{rfq.converted_order_display_id ?? '—'}
              </Link>
            )}
          </div>
        </div>
      </div>

      {savedMessage && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          {savedMessage}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Buyer &amp; delivery</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Buyer</dt>
              <dd className="text-right">
                {rfq.company_name ?? rfq.contact_name ?? '—'} · {rfq.buyer_type}
              </dd>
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
                {[
                  address.address_1,
                  address.city ?? rfq.destination_city,
                  address.postal_code ?? rfq.destination_postal_code,
                  rfq.destination_country,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Assigned seller</dt>
              <dd className="text-right">{rfq.assigned_vendor_name ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Assigned operator</dt>
              <dd className="text-right font-mono text-xs">{rfq.assigned_user_id ?? '—'}</dd>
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
                Attachments (private)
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
                  <span>
                    <span className="font-medium">{item.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {item.vendor_name ?? 'Unassigned seller'}
                      {item.retail_price ? ` · retail ${money(item.retail_price, 'inr')}` : ''}
                      {item.line_reason ? ` · ${item.line_reason}` : ''}
                    </span>
                  </span>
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

      {canManage && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-white p-5">
            <h2 className="font-semibold">Assign</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Assign a seller to quote and/or an operator to own the RFQ. Assignment notifies the seller.
            </p>
            <form action="/api/rfqs" method="post" className="mt-4 space-y-3">
              <input type="hidden" name="intent" value="assign" />
              <input type="hidden" name="rfq_id" value={rfq.id} />
              <label className="block text-sm font-medium">
                Seller
                <select name="vendor_id" defaultValue={rfq.assigned_vendor_id ?? ''} className={field}>
                  <option value="">Unassigned</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.company_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Operator
                <select name="user_id" defaultValue={rfq.assigned_user_id ?? ''} className={field}>
                  <option value="">Unassigned</option>
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.email} ({op.role})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Note
                <input name="note" placeholder="Optional assignment note" className={field} />
              </label>
              <button className={btn}>Save assignment</button>
            </form>
          </section>

          <section className="rounded-2xl border border-border bg-white p-5">
            <h2 className="font-semibold">Override status</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Operator overrides are recorded in the RFQ history and admin audit log. Converted RFQs
              cannot be overridden.
            </p>
            <form action="/api/rfqs" method="post" className="mt-4 space-y-3">
              <input type="hidden" name="intent" value="override" />
              <input type="hidden" name="rfq_id" value={rfq.id} />
              <label className="block text-sm font-medium">
                New status
                <select name="status" defaultValue="" required className={field}>
                  <option value="" disabled>
                    Choose status…
                  </option>
                  {OVERRIDE_STATUSES.filter((s) => s !== rfq.status).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Reason
                <input name="note" required placeholder="Why is this being changed?" className={field} />
              </label>
              <button className={btnGhost}>Apply override</button>
            </form>
          </section>
        </div>
      )}

      {canManage && canQuote && (
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="font-semibold">
            Quote on behalf of seller {latest ? `(new version v${Number(latest.version) + 1})` : ''}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Creates a buyer-visible quotation attributed to the chosen seller. Previous active versions
            are superseded.
          </p>
          <form action="/api/rfqs" method="post" className="mt-5 space-y-5">
            <input type="hidden" name="intent" value="quote" />
            <input type="hidden" name="rfq_id" value={rfq.id} />
            <label className="block max-w-sm text-sm font-medium">
              Seller
              <select name="vendor_id" defaultValue={rfq.assigned_vendor_id ?? ''} className={field}>
                <option value="">Use RFQ&apos;s seller / item seller</option>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.company_name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Item prices (INR, ₹ per unit)
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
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
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <label className="text-xs font-medium">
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
                        <label className="text-xs font-medium">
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
                Valid until *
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
                <input name="delivery_text" defaultValue={latest?.delivery_text ?? ''} className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Notes to buyer
                <textarea name="notes" rows={2} defaultValue={latest?.notes ?? ''} className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Terms
                <textarea name="terms" rows={3} defaultValue={latest?.terms ?? ''} className={field} />
              </label>
            </div>
            <button className={btn}>Send quotation to buyer</button>
          </form>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Quotation history ({quotations.length})</h2>
        {sortedQuotes.length === 0 && (
          <p className="rounded-2xl border border-border bg-white p-5 text-sm text-muted-foreground">
            No quotation submitted yet.
          </p>
        )}
        {sortedQuotes.map((quote) => (
          <article key={quote.id} className="rounded-2xl border border-border bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">
                  Version {quote.version}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {quote.vendor_name ?? 'No seller'} · by {quote.created_by_type}
                    {quote.created_by_email ? ` (${quote.created_by_email})` : ''} · {date(quote.created_at)}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {quote.expired && quote.status === 'submitted' ? 'expired' : quote.status} · valid
                  until {date(quote.valid_until)}
                  {quote.incoterms ? ` · ${quote.incoterms}` : ''}
                </p>
              </div>
              <p className="font-semibold">
                {money(quote.total_inr, 'inr')}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  ({quote.display_currency} @ {quote.fx_rate_to_inr})
                </span>
              </p>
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
              {quote.delivery_min_days != null || quote.delivery_max_days != null
                ? ` · delivery ${quote.delivery_min_days ?? '?'}–${quote.delivery_max_days ?? '?'} days`
                : ''}
            </p>
            {quote.notes && (
              <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm">{quote.notes}</p>
            )}
            {quote.terms && (
              <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">Terms: {quote.terms}</p>
            )}
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Status history</h2>
        {events.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No events recorded.</p>
        ) : (
          <ol className="mt-3 space-y-2 text-sm">
            {events.map((event) => (
              <li key={event.id} className="flex flex-wrap justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                <span>
                  {event.event.replace(/_/g, ' ')}
                  {event.note ? <span className="block text-xs text-muted-foreground">{event.note}</span> : null}
                  {event.data ? (
                    <span className="block font-mono text-[11px] text-muted-foreground">
                      {JSON.stringify(event.data)}
                    </span>
                  ) : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {date(event.created_at)} · {event.actor_email ?? event.actor_type}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
