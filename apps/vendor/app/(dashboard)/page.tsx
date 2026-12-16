import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { date, money } from '@/lib/format'

export default async function DashboardPage() {
  const { vendor, products, orders, payouts } = await requireDashboard()
  const pendingPayout = payouts
    .filter((p) => p.status === 'pending' || p.status === 'processing')
    .reduce((sum, p) => sum + Number(p.net_amount ?? 0), 0)
  const recent = orders.slice(0, 5)

  const stats = [
    { label: 'Live products', value: String(products.length), href: '/products' },
    { label: 'Orders', value: String(orders.length), href: '/orders' },
    { label: 'Pending payout', value: money(pendingPayout), href: '/payouts' },
    { label: 'Commission', value: `${vendor.commission_rate}%`, href: '/settings' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {vendor.fulfillment_type.replace('_', ' ')} · {vendor.payout_schedule} payouts
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-border bg-white p-5 transition-colors hover:border-brand-300"
          >
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold">{stat.value}</p>
          </Link>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-white">
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="font-semibold">Recent orders</h2>
          <Link href="/orders" className="text-sm font-medium text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-3 p-5 text-sm">
                <span className="font-mono text-xs text-muted-foreground">
                  #{order.display_id}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ')}
                </span>
                <span className="text-muted-foreground">{date(order.created_at)}</span>
                <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>
                  {order.status}
                </Badge>
                <span className="w-24 text-right font-semibold">
                  {money(order.total, order.currency_code)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
