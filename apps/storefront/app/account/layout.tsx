import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAccount } from '@/lib/auth'

export const metadata = { title: 'My account' }

const NAV = [
  { href: '/account', label: 'Profile' },
  { href: '/account/orders', label: 'Orders' },
  { href: '/account/rfqs', label: 'Quotations' },
  { href: '/account/reviews', label: 'Reviews' },
  { href: '/account/tickets', label: 'Support' },
  { href: '/account/notifications', label: 'Notifications' },
  { href: '/account/addresses', label: 'Addresses' },
  { href: '/account/business', label: 'Business profile' },
]

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount()
  if (!account) redirect('/login')

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">Indikartz</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">My account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {account.customer.email} ·{' '}
            <span className="uppercase">{account.profile.buyer_type}</span> buyer
          </p>
        </div>
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="h-10 rounded-full border border-border px-4 text-sm font-medium text-muted-foreground hover:bg-muted"
          >
            Sign out
          </button>
        </form>
      </div>

      <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-border pb-3" aria-label="Account">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-8">{children}</div>
    </div>
  )
}
