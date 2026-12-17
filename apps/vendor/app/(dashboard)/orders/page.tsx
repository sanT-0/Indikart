import { Badge, Button, Input } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { date, dateTime, money } from '@/lib/format'

export const metadata = { title: 'Orders' }

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    shipped?: string
    ship_error?: string
    accepted?: string
    rejected?: string
    accept_error?: string
  }>
}) {
  const { orders } = await requireDashboard()
  const { shipped, ship_error, accepted, rejected, accept_error } = await searchParams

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
      {accepted && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Order accepted. You can now fulfil and add tracking.
        </p>
      )}
      {rejected && (
        <p className="rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground">
          Order rejected. The Indikartz team will follow up.
        </p>
      )}
      {ship_error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {ship_error === '1' ? 'Courier and tracking number are required.' : ship_error}
        </p>
      )}
      {accept_error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {accept_error}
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
                  {order.acceptance?.status === 'rejected' ? (
                    <div className="space-y-1">
                      <Badge variant="error">rejected</Badge>
                      {order.acceptance.rejected_reason && (
                        <p className="text-xs text-muted-foreground">{order.acceptance.rejected_reason}</p>
                      )}
                    </div>
                  ) : !order.acceptance || order.acceptance.status === 'pending' ? (
                    <div className="space-y-2">
                      <form action="/api/orders/acceptance" method="post">
                        <input type="hidden" name="order_id" value={order.id} />
                        <input type="hidden" name="status" value="accepted" />
                        <Button type="submit" size="sm">
                          Accept order
                        </Button>
                      </form>
                      <details>
                        <summary className="cursor-pointer text-xs text-muted-foreground">Reject order</summary>
                        <form action="/api/orders/acceptance" method="post" className="mt-2 space-y-2">
                          <input type="hidden" name="order_id" value={order.id} />
                          <input type="hidden" name="status" value="rejected" />
                          <Input
                            name="reason"
                            placeholder="Why can't you fulfil?"
                            required
                            className="h-8 text-xs"
                            aria-label={`Rejection reason for order ${order.display_id}`}
                          />
                          <Button type="submit" size="sm" variant="outline">
                            Reject
                          </Button>
                        </form>
                      </details>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {order.shipments.map((shipment) => (
                        <div key={shipment.id} className="space-y-1 rounded-lg border border-border p-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={shipment.status === 'delivered' ? 'success' : 'warning'}>
                              {shipment.status}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{shipment.carrier}</span>
                          </div>
                          {shipment.tracking_url ? (
                            <a
                              href={shipment.tracking_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block font-mono text-xs text-brand-600 underline"
                            >
                              {shipment.tracking_number}
                            </a>
                          ) : (
                            <p className="font-mono text-xs">{shipment.tracking_number}</p>
                          )}
                          {shipment.items.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {shipment.items
                                .map((item) => `${item.title} × ${item.quantity}`)
                                .join(', ')}
                            </p>
                          )}
                          {shipment.events.length > 0 && (
                            <ol className="space-y-1 border-l border-border pl-2 text-xs">
                              {shipment.events.map((event) => (
                                <li key={event.id}>
                                  <span className="font-medium">
                                    {event.status.replace(/_/g, ' ')}
                                  </span>
                                  {event.location && <span> · {event.location}</span>}
                                  <span className="text-muted-foreground">
                                    {' '}
                                    · {dateTime(event.created_at)}
                                  </span>
                                  {event.note && (
                                    <p className="text-muted-foreground">{event.note}</p>
                                  )}
                                </li>
                              ))}
                            </ol>
                          )}
                          {shipment.exceptions && shipment.exceptions.length > 0 && (
                            <ul className="space-y-1 rounded-md border border-red-200 bg-red-50/50 p-2 text-xs">
                              {shipment.exceptions.map((exception) => (
                                <li key={exception.id}>
                                  <Badge variant={exception.status === 'open' ? 'error' : 'success'}>
                                    {exception.status}
                                  </Badge>{' '}
                                  <span className="font-medium capitalize">
                                    {exception.kind.replace(/_/g, ' ')}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {' '}
                                    · {date(exception.created_at)}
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
                          )}
                          {shipment.status === 'shipped' && (
                            <details className="pt-1">
                              <summary className="cursor-pointer text-xs text-muted-foreground">
                                Add tracking update
                              </summary>
                              <form
                                action="/api/orders/shipment"
                                method="post"
                                className="mt-1 space-y-1"
                              >
                                <input type="hidden" name="order_id" value={order.id} />
                                <input type="hidden" name="shipment_id" value={shipment.id} />
                                <input type="hidden" name="carrier" value={shipment.carrier} />
                                <input
                                  type="hidden"
                                  name="tracking_number"
                                  value={shipment.tracking_number}
                                />
                                <input
                                  type="hidden"
                                  name="tracking_url"
                                  value={shipment.tracking_url ?? ''}
                                />
                                <input type="hidden" name="status" value="shipped" />
                                <select
                                  name="event_status"
                                  required
                                  defaultValue="in_transit"
                                  className="h-8 w-full rounded-lg border border-border bg-white px-2 text-xs"
                                  aria-label={`Tracking update status for order ${order.display_id}`}
                                >
                                  <option value="in_transit">In transit</option>
                                  <option value="out_for_delivery">Out for delivery</option>
                                  <option value="exception">Exception</option>
                                </select>
                                <Input
                                  name="event_location"
                                  placeholder="Location (optional)"
                                  className="h-8 text-xs"
                                  aria-label={`Tracking update location for order ${order.display_id}`}
                                />
                                <Input
                                  name="event_note"
                                  placeholder="Note (optional)"
                                  className="h-8 text-xs"
                                  aria-label={`Tracking update note for order ${order.display_id}`}
                                />
                                <Button type="submit" size="sm" variant="outline">
                                  Add update
                                </Button>
                              </form>
                            </details>
                          )}
                          {shipment.status !== 'delivered' && (
                            <form action="/api/orders/shipment" method="post" className="pt-1">
                              <input type="hidden" name="order_id" value={order.id} />
                              <input type="hidden" name="shipment_id" value={shipment.id} />
                              <input type="hidden" name="carrier" value={shipment.carrier} />
                              <input
                                type="hidden"
                                name="tracking_number"
                                value={shipment.tracking_number}
                              />
                              <input
                                type="hidden"
                                name="tracking_url"
                                value={shipment.tracking_url ?? ''}
                              />
                              <input type="hidden" name="status" value="delivered" />
                              <Button type="submit" size="sm" variant="outline">
                                Mark delivered
                              </Button>
                            </form>
                          )}
                        </div>
                      ))}
                      {order.items.some((item) => item.remaining_quantity > 0) && (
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
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">
                              {order.shipments.length > 0 ? 'Next shipment' : 'Items in this shipment'}
                            </p>
                            {order.items
                              .filter((item) => item.remaining_quantity > 0)
                              .map((item) => (
                                <div key={item.id} className="flex items-center gap-2">
                                  <input type="hidden" name="item_id" value={item.id} />
                                  <span className="flex-1 text-xs">
                                    {item.title}{' '}
                                    <span className="text-muted-foreground">
                                      ({item.remaining_quantity} left)
                                    </span>
                                  </span>
                                  <Input
                                    name="item_quantity"
                                    type="number"
                                    min={0}
                                    max={item.remaining_quantity}
                                    step="any"
                                    defaultValue={0}
                                    className="h-8 w-20 text-xs"
                                    aria-label={`Quantity to ship for ${item.title} in order ${order.display_id}`}
                                  />
                                </div>
                              ))}
                          </div>
                          <Button type="submit" size="sm">
                            Mark shipped
                          </Button>
                        </form>
                      )}
                    </div>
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
