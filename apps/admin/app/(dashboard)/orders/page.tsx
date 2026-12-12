import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Orders' }

export default async function OrdersPage() {
  const { stats, recent_orders } = await requireDashboard()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">{stats.orders_today} orders today.</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Order</th>
              <th className="p-4 font-medium">Customer</th>
              <th className="p-4 font-medium">Placed</th>
              <th className="p-4 font-medium">Items</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {recent_orders.map((order) => (
              <tr key={order.id}>
                <td className="p-4 font-mono text-xs">#{order.display_id}</td>
                <td className="p-4">{order.email}</td>
                <td className="p-4 whitespace-nowrap">{date(order.created_at)}</td>
                <td className="p-4">
                  <ul className="space-y-1">
                    {order.items.map((item) => (
                      <li key={item.title}>{item.title} × {item.quantity}</li>
                    ))}
                  </ul>
                </td>
                <td className="p-4">
                  <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>
                    {order.status}
                  </Badge>
                </td>
                <td className="p-4 text-right font-semibold">{money(order.total, order.currency_code)}</td>
              </tr>
            ))}
            {recent_orders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted-foreground">No orders yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}