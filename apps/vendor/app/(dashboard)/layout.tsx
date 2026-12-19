import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'

const NAV = [
  { href: '/', label: 'Dashboard' },
  { href: '/products', label: 'Products' },
  { href: '/orders', label: 'Orders' },
  { href: '/rfqs', label: 'RFQs' },
  { href: '/payouts', label: 'Payouts' },
  { href: '/settings', label: 'Settings' },
  { href: '/tickets', label: 'Tickets' },
  { href: '/notifications', label: 'Notifications' },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { vendor } = await requireDashboard()

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-b border-border bg-white lg:w-64 lg:border-b-0 lg:border-r">
        <div className="p-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Indikartz</p>
          <p className="mt-1 truncate text-lg font-bold">{vendor.company_name}</p>
          <Badge
            className="mt-2"
            variant={
              vendor.kyc_status === 'verified'
                ? 'success'
                : vendor.kyc_status === 'rejected'
                  ? 'error'
                  : 'warning'
            }
          >
            KYC {vendor.kyc_status}
          </Badge>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <form action="/api/logout" method="post" className="hidden p-3 lg:block">
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-accent">
            Sign out
          </button>
        </form>
      </aside>

      <main className="flex-1 p-4 sm:p-8">{children}</main>
    </div>
  )
}
