import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { requireSupplier } from '@/lib/session'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supplier = await requireSupplier()

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-b border-border bg-white lg:w-64 lg:border-b-0 lg:border-r">
        <div className="p-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Indikartz</p>
          <p className="mt-1 truncate text-lg font-bold">{supplier.company_name}</p>
          <Badge
            className="mt-2"
            variant={supplier.status === 'active' ? 'success' : 'warning'}
          >
            {supplier.status}
          </Badge>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          <Link
            href="/"
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            Dashboard
          </Link>
          <Link
            href="/purchase-orders"
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            Purchase orders
          </Link>
          <Link
            href="/notifications"
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            Notifications
          </Link>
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
