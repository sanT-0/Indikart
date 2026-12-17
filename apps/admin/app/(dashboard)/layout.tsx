import Link from 'next/link'
import { requireDashboard, requireMe } from '@/lib/session'
import { can, type AdminArea } from '@/lib/rbac'

const NAV: { href: string; label: string; icon: string; area: AdminArea }[] = [
  { href: '/', label: 'Overview', icon: '📊', area: 'overview' },
  { href: '/orders', label: 'Orders', icon: '📦', area: 'orders' },
  { href: '/export-ops', label: 'Export ops', icon: '🚢', area: 'export-ops' },
  { href: '/rfqs', label: 'RFQs', icon: '📝', area: 'rfqs' },
  { href: '/products', label: 'Products', icon: '🏷️', area: 'products' },
  { href: '/catalogue', label: 'Catalogue', icon: '🗂️', area: 'catalogue' },
  { href: '/compliance', label: 'Compliance', icon: '🛡️', area: 'compliance' },
  { href: '/shipping', label: 'Shipping', icon: '🚚', area: 'shipping' },
  { href: '/pricing', label: 'Pricing', icon: '🏷️', area: 'pricing' },
  { href: '/vendors', label: 'Vendors', icon: '👥', area: 'vendors' },
  { href: '/buyers', label: 'Buyers', icon: '🧑‍💼', area: 'buyers' },
  { href: '/suppliers', label: 'Suppliers', icon: '🏭', area: 'suppliers' },
  { href: '/payouts', label: 'Payouts', icon: '💰', area: 'payouts' },
  { href: '/payments', label: 'Payments', icon: '💳', area: 'payments' },
  { href: '/notifications', label: 'Notifications', icon: '📬', area: 'notifications' },
  { href: '/reviews', label: 'Reviews', icon: '⭐', area: 'reviews' },
  { href: '/tickets', label: 'Tickets', icon: '🎫', area: 'tickets' },
  { href: '/content', label: 'Content', icon: '📄', area: 'content' },
  { href: '/reports', label: 'Reports', icon: '📈', area: 'reports' },
  { href: '/settings', label: 'Settings', icon: '⚙️', area: 'settings' },
  { href: '/audit', label: 'Audit log', icon: '🧾', area: 'audit' },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [{ stats }, me] = await Promise.all([requireDashboard(), requireMe()])
  const nav = NAV.filter((item) => can(me.role, item.area))

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-b border-border bg-white lg:w-64 lg:border-b-0 lg:border-r lg:sticky lg:top-0 lg:h-screen">
        <div className="p-5 border-b border-border">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Indikartz</p>
          <p className="mt-1 truncate text-lg font-bold">Admin</p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {me.email} · <span className="font-semibold uppercase">{me.role}</span>
          </p>
        </div>

        <nav className="flex flex-col gap-1 p-3">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <form action="/api/logout" method="post" className="mt-auto p-3 border-t border-border">
          <button className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-accent">
            <span aria-hidden>🚪</span> Sign out
          </button>
        </form>
      </aside>

      <main className="flex-1 p-4 sm:p-8">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
              <p className="mt-1 text-sm text-muted-foreground">Marketplace operations overview.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Revenue today: {stats.revenue_today.toLocaleString()}</span>
              <span className="text-sm text-muted-foreground">Orders: {stats.orders_today}</span>
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  )
}
