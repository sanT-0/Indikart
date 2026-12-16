import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { getAdminOrder } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Order detail' }

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireArea('orders')
  const { id } = await params
  const token = await requireToken()
  const data = await getAdminOrder(token, id)

  if (!data) {
    return (
      <div className="space-y-4">
        <Link href="/orders" className="text-sm text-brand-600 underline">
          ← All orders
        </Link>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load this order.
        </p>
      </div>
    )
  }

  const { order, finance, status_history: history } = data
  const address = order.shipping_address

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/orders" className="text-sm text-brand-600 underline">
            ← All orders
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Order #{order.display_id}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.email} · placed {date(order.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>{order.status}</Badge>
          <a
            href={`/api/orders/documents?id=${order.id}&kind=auto`}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-brand-600 underline"
          >
            Invoice
          </a>
          <a
            href={`/api/orders/documents?id=${order.id}&kind=packing`}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-brand-600 underline"
          >
            Packing list
          </a>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Delivery</h2>
          {address ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {[address.first_name, address.last_name].filter(Boolean).join(' ')}
              <br />
              {address.address_1}
              <br />
              {[address.city, address.province, address.postal_code].filter(Boolean).join(', ')}
              <br />
              {address.country_code}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No shipping address recorded.</p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Finance snapshot</h2>
          {finance ? (
            <div className="mt-2 space-y-2 text-sm">
              <dl className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                <dt>Charge currency</dt>
                <dd className="font-mono uppercase">{finance.charge_currency}</dd>
                <dt>Display currency</dt>
                <dd className="font-mono uppercase">{finance.display_currency}</dd>
                <dt>FX (1 display = INR)</dt>
                <dd className="font-mono">{finance.exchange_rate}</dd>
                <dt>FX source</dt>
                <dd>{finance.rate_source}</dd>
                <dt>Destination</dt>
                <dd>{finance.destination_country_code ?? '—'}</dd>
              </dl>
              <div className="space-y-1 border-t border-border pt-2">
                <Row label="Products" value={money(finance.breakdown.product_total, finance.charge_currency)} />
                <Row label="Shipping" value={money(finance.breakdown.shipping_total, finance.charge_currency)} />
                <Row label="Handling" value={money(finance.breakdown.handling_total, finance.charge_currency)} />
                <Row label="Duty estimate" value={money(finance.breakdown.duty_estimate, finance.charge_currency)} />
                <Row label="Tax" value={money(finance.breakdown.tax_total, finance.charge_currency)} />
                <div className="flex justify-between border-t border-border pt-1 font-semibold">
                  <span>Total</span>
                  <span>{money(finance.breakdown.grand_total, finance.charge_currency)}</span>
                </div>
                {finance.display_totals?.grand_total != null && (
                  <p className="text-xs text-muted-foreground">
                    Display total ≈ {money(finance.display_totals.grand_total, finance.display_currency)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No finance snapshot recorded.</p>
          )}
        </section>
      </div>

      <section className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Item</th>
              <th className="p-4 font-medium">Qty</th>
              <th className="p-4 font-medium">Unit price</th>
              <th className="p-4 font-medium">Price snapshot</th>
              <th className="p-4 font-medium">HS / origin</th>
              <th className="p-4 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {order.items.map((item) => {
              const snap = item.line_extension?.price_snapshot
              return (
                <tr key={item.id} className="align-top">
                  <td className="p-4">
                    <p className="font-medium">{item.title}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{item.product_id}</p>
                  </td>
                  <td className="p-4">{item.quantity}</td>
                  <td className="p-4">{money(item.unit_price, order.currency_code)}</td>
                  <td className="p-4 text-xs">
                    {snap ? (
                      <>
                        <span className="font-semibold uppercase">{snap.price_source}</span>
                        <br />
                        Retail {money(Number(snap.retail_price ?? 0), order.currency_code)}
                        {snap.price_rule_id ? (
                          <>
                            <br />
                            Rule <span className="font-mono">{snap.price_rule_id}</span>
                          </>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-4 text-xs">
                    {item.line_extension ? (
                      <>
                        <span className="font-mono">{item.line_extension.hs_code ?? '—'}</span>
                        <br />
                        {item.line_extension.country_of_origin ?? '—'} ·{' '}
                        {item.line_extension.unit_code}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right font-semibold">
                    {money(item.total, order.currency_code)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Status history</h2>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No status changes recorded.</p>
          ) : (
            <ol className="mt-3 space-y-3 text-sm">
              {history.map((entry) => (
                <li key={entry.id} className="border-l-2 border-border pl-3">
                  <p className="font-medium">
                    {entry.status}{' '}
                    <span className="text-xs font-normal uppercase text-muted-foreground">
                      {entry.scope}
                    </span>
                  </p>
                  {entry.note && <p className="text-xs text-muted-foreground">{entry.note}</p>}
                  <p className="text-[11px] text-muted-foreground">
                    {date(entry.created_at)} · {entry.changed_by ?? 'system'}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Shipments</h2>
          {order.shipments.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Not shipped yet.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {order.shipments.map((shipment, i) => (
                <li key={`${shipment.vendor_name}-${i}`}>
                  <p className="font-medium">{shipment.vendor_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {shipment.carrier} ·{' '}
                    {shipment.tracking_url ? (
                      <a
                        href={shipment.tracking_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-brand-600 underline"
                      >
                        {shipment.tracking_number}
                      </a>
                    ) : (
                      <span className="font-mono">{shipment.tracking_number}</span>
                    )}
                  </p>
                  <Badge variant={shipment.status === 'delivered' ? 'success' : 'warning'}>
                    {shipment.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  )
}
