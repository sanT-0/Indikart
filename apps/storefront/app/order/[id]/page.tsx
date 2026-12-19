import Link from 'next/link'
import { Badge, Button, Input, Label } from '@indikart/ui'
import { formatCurrency, formatDate } from '@indikart/ui/utils'
import { OrderPayButton } from '@/components/order-pay-button'
import { fetchOrderStatus } from '@/lib/order'
import { getLocale, getT } from '@/lib/i18n/server'

export const metadata = { title: 'Track order' }

export default async function OrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ email?: string }>
}) {
  const { id } = await params
  const { email } = await searchParams
  const { t } = await getT()
  const locale = await getLocale()
  const order = email ? await fetchOrderStatus(id, email) : null

  const money = (amount: number) =>
    formatCurrency(Number(amount) / 100, order?.currency_code.toUpperCase() ?? 'INR', locale)

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">{t('track.title')}</h1>

      {!order && (
        <div className="mt-6 space-y-4">
          {email && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
              {t('track.notFound')}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {t('track.hint')}
          </p>
          <form className="max-w-sm space-y-3" method="get">
            <div>
              <Label htmlFor="email">{t('track.emailLabel')}</Label>
              <Input id="email" name="email" type="email" required className="mt-1" defaultValue={email ?? ''} />
            </div>
            <Button type="submit">{t('track.findOrder')}</Button>
          </form>
        </div>
      )}

      {order && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">Order #{order.display_id}</p>
                <p className="text-sm text-muted-foreground">
                  {t('track.placed', { date: formatDate(order.created_at, locale) })}
                </p>
              </div>
              <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>
                {order.status}
              </Badge>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {order.items.map((item) => (
                <li key={item.title} className="flex justify-between gap-4">
                  <span>
                    {item.title} × {item.quantity}
                  </span>
                  <span className="font-medium">{money(item.total)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex justify-between border-t border-border pt-3 text-sm font-semibold">
              <span>{t('track.total')}</span>
              <span>{money(order.total)}</span>
            </p>
            {order.finance && (
              <div className="mt-4 space-y-1.5 rounded-xl border border-border bg-muted/30 p-3 text-xs">
                <p className="font-semibold text-muted-foreground">
                  Landed cost breakdown · ship to {order.finance.destination_country_code ?? '—'} ·{' '}
                  {order.finance.display_currency.toUpperCase()} at 1:{order.finance.exchange_rate}
                </p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Products</span>
                  <span>{money(order.finance.breakdown.product_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{money(order.finance.breakdown.shipping_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Handling</span>
                  <span>{money(order.finance.breakdown.handling_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duty estimate</span>
                  <span>{money(order.finance.breakdown.duty_estimate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{money(order.finance.breakdown.tax_total)}</span>
                </div>
              </div>
            )}
            {order.finance?.display_totals?.grand_total != null && (
              <p className="mt-2 text-xs text-muted-foreground">
                Display total ≈{' '}
                {formatCurrency(
                  Number(order.finance.display_totals.grand_total) / 100,
                  order.finance.display_currency,
                  locale
                )}
              </p>
            )}
            {order.payable && email && (
              <OrderPayButton
                orderId={order.id}
                email={email}
                displayId={order.display_id}
                total={order.total}
                provider={order.payable_provider ?? null}
              />
            )}
            <a
              href={`/api/order-documents?id=${order.id}&email=${encodeURIComponent(email ?? '')}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block text-sm text-brand-600 underline"
            >
              {t('track.invoice')}
            </a>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6">
            <h2 className="text-lg font-semibold">{t('track.shipments')}</h2>
            {order.shipments.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {t('track.awaiting')}
              </p>
            ) : (
              <ul className="mt-3 space-y-4">
                {order.shipments.map((shipment) => (
                  <li key={shipment.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{shipment.vendor_name}</p>
                      <Badge variant={shipment.status === 'delivered' ? 'success' : 'warning'}>
                        {shipment.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{shipment.carrier}</p>
                    {shipment.tracking_url ? (
                      <a
                        href={shipment.tracking_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block font-mono text-sm text-brand-600 underline"
                      >
                        {shipment.tracking_number}
                      </a>
                    ) : (
                      <p className="mt-1 font-mono text-sm">{shipment.tracking_number}</p>
                    )}
                    {shipment.items.length > 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {shipment.items
                          .map((item) => `${item.title} × ${item.quantity}`)
                          .join(', ')}
                      </p>
                    )}
                    {shipment.events.length > 0 && (
                      <ol className="mt-2 space-y-1 border-l border-border pl-3 text-xs">
                        {shipment.events.map((event) => (
                          <li key={event.id}>
                            <span className="font-medium">
                              {event.status.replace(/_/g, ' ')}
                            </span>
                            {event.location && <span> · {event.location}</span>}
                            <span className="text-muted-foreground">
                              {' '}
                              ·{' '}
                              {formatDate(event.created_at, locale, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {event.note && (
                              <p className="text-muted-foreground">{event.note}</p>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {(order.exceptions ?? []).length > 0 && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-3">
                <h3 className="text-sm font-semibold">Shipment updates</h3>
                <ul className="mt-2 space-y-2 text-xs">
                  {(order.exceptions ?? []).map((exception) => (
                    <li key={exception.id}>
                      <Badge variant={exception.status === 'open' ? 'error' : 'success'}>
                        {exception.status}
                      </Badge>{' '}
                      <span className="font-medium capitalize">
                        {exception.kind.replace(/_/g, ' ')}
                      </span>{' '}
                      <span className="text-muted-foreground">
                        ·{' '}
                        {formatDate(exception.created_at, locale, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <p className="text-muted-foreground">{exception.note}</p>
                      {exception.resolution && (
                        <p className="text-muted-foreground">
                          Resolution: {exception.resolution}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-8">
        <Button variant="outline" asChild>
          <Link href="/products">{t('checkout.continueShopping')}</Link>
        </Button>
      </div>
    </div>
  )
}
