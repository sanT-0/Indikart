import { Badge, Button, Input } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Orders' }

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ shipped?: string; ship_error?: string }>
}) {
  const { orders } = await requireDashboard()
  const { shipped, ship_error } = await searchParams

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {orders.length} orders containing your products. Add tracking to mark them shipped.
        </p>
      </div>

      {shipped && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Shipment saved. The customer and operator can now see the tracking number.
        </p>
      )}
      {ship_error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {ship_error === '1' ? 'Courier and tracking number are required.' : ship_error}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Order</th>
              <th className="p-4 font-medium">Placed</th>
              <th className="p-4 font-medium">Items</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">Your share</th>
              <th className="p-4 font-medium">Fulfilment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr key={order.id} className="align-top">
                <td className="p-4 font-mono text-xs">#{order.display_id}</td>
                <td className="p-4 whitespace-nowrap">{date(order.created_at)}</td>
                <td className="p-4">
                  <ul className="space-y-1">
                    {order.items.map((item) => (
                      <li key={item.title}>
                        {item.title} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                </td>
                <td className="p-4">
                  <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>
                    {order.status}
                  </Badge>
                </td>
                <td className="p-4 text-right font-semibold">
                  {money(order.total, order.currency_code)}
                </td>
                <td className="p-4">
                  {order.shipment ? (
                    <div className="space-y-1">
                      <Badge variant={order.shipment.status === 'delivered' ? 'success' : 'warning'}>
                        {order.shipment.status}
                      </Badge>
                      <p className="text-xs text-muted-foreground">{order.shipment.carrier}</p>
                      {order.shipment.tracking_url ? (
                        <a
                          href={order.shipment.tracking_url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-xs text-brand-600 underline"
                        >
                          {order.shipment.tracking_number}
                        </a>
                      ) : (
                        <p className="font-mono text-xs">{order.shipment.tracking_number}</p>
                      )}
                      {order.shipment.status !== 'delivered' && (
                        <form action="/api/orders/shipment" method="post" className="pt-2">
                          <input type="hidden" name="order_id" value={order.id} />
                          <input type="hidden" name="carrier" value={order.shipment.carrier} />
                          <input
                            type="hidden"
                            name="tracking_number"
                            value={order.shipment.tracking_number}
                          />
                          <input
                            type="hidden"
                            name="tracking_url"
                            value={order.shipment.tracking_url ?? ''}
                          />
                          <input type="hidden" name="status" value="delivered" />
                          <Button type="submit" size="sm" variant="outline">
                            Mark delivered
                          </Button>
                        </form>
                      )}
                    </div>
                  ) : (
                    <form action="/api/orders/shipment" method="post" className="space-y-2">
                      <input type="hidden" name="order_id" value={order.id} />
                      <Input
                        name="carrier"
                        placeholder="Courier (e.g. Delhivery)"
                        required
                        className="h-8 text-xs"
                        aria-label={`Courier for order ${order.display_id}`}
                      />
                      <Input
                        name="tracking_number"
                        placeholder="Tracking number"
                        required
                        className="h-8 text-xs"
                        aria-label={`Tracking number for order ${order.display_id}`}
                      />
                      <Input
                        name="tracking_url"
                        type="url"
                        placeholder="Tracking link (optional)"
                        className="h-8 text-xs"
                        aria-label={`Tracking link for order ${order.display_id}`}
                      />
                      <Button type="submit" size="sm">
                        Mark shipped
                      </Button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted-foreground">
                  No orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
