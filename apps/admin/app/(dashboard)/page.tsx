import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { requireDashboard, requireMe } from '@/lib/session'
import { can, type AdminArea } from '@/lib/rbac'
import { money } from '@/lib/format'

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>
}) {
  const [{ stats, recent_orders, recent_vendors, pending_payouts }, me, { denied }] =
    await Promise.all([requireDashboard(), requireMe(), searchParams])

  const kpis = [
    { label: 'Revenue today', value: money(stats.revenue_today), href: '/orders', icon: '💰', area: 'orders' as AdminArea },
    { label: 'Orders today', value: String(stats.orders_today), href: '/orders', icon: '📦', area: 'orders' as AdminArea },
    { label: 'Active vendors', value: String(stats.active_vendors), href: '/vendors', icon: '👥', area: 'vendors' as AdminArea },
    { label: 'Pending payouts', value: money(stats.pending_payouts), href: '/payouts', icon: '💰', area: 'payouts' as AdminArea },
  ].filter((kpi) => can(me.role, kpi.area))

  return (
    <div className="space-y-8">
      {denied && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
          Your role ({me.role}) does not have access to that page.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="flex items-center gap-4 rounded-2xl border border-border bg-white p-5 transition-colors hover:border-brand-300"
          >
            <span className="text-3xl" aria-hidden>{kpi.icon}</span>
            <div>
              <p className="text-sm text-muted-foreground">{kpi.label}</p>
              <p className="mt-1 text-2xl font-bold">{kpi.value}</p>
            </div>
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
        {recent_orders.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent_orders.slice(0, 5).map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-3 p-5 text-sm">
                <span className="font-mono text-xs text-muted-foreground">#{order.display_id}</span>
                <span className="min-w-0 flex-1 truncate">{order.email}</span>
                <span className="text-muted-foreground">{order.items.length} items</span>
                <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>{order.status}</Badge>
                <span className="w-28 text-right font-semibold">{money(order.total, order.currency_code)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold mb-4">New vendors</h2>
          {recent_vendors.length === 0 ? (
            <p className="text-sm text-muted-foreground">No vendors yet.</p>
          ) : (
            <ul className="space-y-3">
              {recent_vendors.slice(0, 5).map((vendor) => (
                <li key={vendor.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{vendor.company_name}</p>
                    <p className="text-xs text-muted-foreground">{vendor.fulfillment_type.replace('_', ' ')} · {vendor.commission_rate}% commission</p>
                  </div>
                  <Badge variant={vendor.kyc_status === 'verified' ? 'success' : 'warning'}>
                    {vendor.kyc_status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold mb-4">Pending payouts</h2>
          {pending_payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending payouts.</p>
          ) : (
            <ul className="space-y-3">
              {pending_payouts.slice(0, 5).map((payout) => (
                <li key={payout.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{payout.vendor_name}</p>
                    <p className="text-xs text-muted-foreground">{payout.period_start} – {payout.period_end}</p>
                  </div>
                  <span className="font-semibold">{money(payout.net_amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}