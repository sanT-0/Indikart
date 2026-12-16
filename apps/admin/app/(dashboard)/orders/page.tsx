import { Badge } from '@indikart/ui'
import { getAdminOrders } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Orders' }

export default async function OrdersPage() {
  await requireArea('orders')
  const token = await requireToken()
  const data = await getAdminOrders(token, { limit: 100 })
  const orders = data?.orders ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {orders.length} orders, newest first. Shipments are reported per vendor.
        </p>
      </div>

      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load orders. Please refresh.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Order</th>
              <th className="p-4 font-medium">Customer</th>
              <th className="p-4 font-medium">Placed</th>
              <th className="p-4 font-medium">Items</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Shipments</th>
              <th className="p-4 font-medium">Documents</th>
              <th className="p-4 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr key={order.id} className="align-top">
                <td className="p-4 font-mono text-xs">
                  <a href={`/orders/${order.id}`} className="text-brand-600 underline">
                    #{order.display_id}
                  </a>
                </td>
                <td className="p-4">{order.email}</td>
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
                <td className="p-4">
                  {order.shipments.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Not shipped</span>
                  ) : (
                    <ul className="space-y-2">
                      {order.shipments.map((shipment) => (
                        <li key={shipment.vendor_name} className="text-xs">
                          <p className="font-medium">{shipment.vendor_name}</p>
                          <p className="text-muted-foreground">{shipment.carrier}</p>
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
                            <p className="font-mono">{shipment.tracking_number}</p>
                          )}
                          <Badge variant={shipment.status === 'delivered' ? 'success' : 'warning'}>
                            {shipment.status}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="p-4">
                  <div className="flex flex-col gap-1 text-xs">
                    <a
                      href={`/api/orders/documents?id=${order.id}&kind=auto`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 underline"
                    >
                      Invoice
                    </a>
                    <a
                      href={`/api/orders/documents?id=${order.id}&kind=packing`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 underline"
                    >
                      Packing list
                    </a>
                  </div>
                </td>
                <td className="p-4 text-right font-semibold">
                  {money(order.total, order.currency_code)}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={8} className="p-6 text-center text-muted-foreground">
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
