import Link from 'next/link'
import { Badge, Button, Input, Label } from '@indikart/ui'
import { formatCurrency, formatDate } from '@indikart/ui/utils'
import { fetchOrderStatus } from '@/lib/order'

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
  const order = email ? await fetchOrderStatus(id, email) : null

  const money = (amount: number) =>
    formatCurrency(Number(amount) / 100, order?.currency_code.toUpperCase() ?? 'INR', 'en-IN')

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Track your order</h1>

      {!order && (
        <div className="mt-6 space-y-4">
          {email && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
              We couldn&apos;t find that order. Check the email you used at checkout and try again.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Enter the email you used at checkout to see shipment status and tracking.
          </p>
          <form className="max-w-sm space-y-3" method="get">
            <div>
              <Label htmlFor="email">Email address</Label>
              <Input id="email" name="email" type="email" required className="mt-1" defaultValue={email ?? ''} />
            </div>
            <Button type="submit">Find order</Button>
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
                  Placed {formatDate(order.created_at, 'en-IN')}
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
              <span>Total</span>
              <span>{money(order.total)}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6">
            <h2 className="text-lg font-semibold">Shipments</h2>
            {order.shipments.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Awaiting shipment — the seller hasn&apos;t added tracking yet. Check back soon.
              </p>
            ) : (
              <ul className="mt-3 space-y-4">
                {order.shipments.map((shipment) => (
                  <li key={shipment.vendor_name} className="border-t border-border pt-3 first:border-0 first:pt-0">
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
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="mt-8">
        <Button variant="outline" asChild>
          <Link href="/products">Continue shopping</Link>
        </Button>
      </div>
    </div>
  )
}
