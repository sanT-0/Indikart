import Link from 'next/link'
import { requireSupplier } from '@/lib/session'

export default async function DashboardPage() {
  const supplier = await requireSupplier()

  const details = [
    { label: 'Company', value: supplier.company_name },
    { label: 'Contact', value: supplier.contact_name ?? '—' },
    { label: 'Email', value: supplier.login_email ?? supplier.email },
    { label: 'Phone', value: supplier.phone ?? '—' },
    { label: 'GSTIN', value: supplier.gstin ?? '—' },
    { label: 'PAN', value: supplier.pan ?? '—' },
    {
      label: 'Address',
      value:
        [supplier.address, supplier.city, supplier.state, supplier.postal_code, supplier.country_code]
          .filter(Boolean)
          .join(', ') || '—',
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Purchase orders from Indikartz will appear here.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-white">
        <div className="border-b border-border p-5">
          <h2 className="font-semibold">Supplier profile</h2>
        </div>
        <dl className="grid gap-4 p-5 sm:grid-cols-2">
          {details.map((item) => (
            <div key={item.label}>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {item.label}
              </dt>
              <dd className="mt-1 text-sm">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Purchase orders</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Open{' '}
          <Link href="/purchase-orders" className="text-brand-600 underline">
            Purchase orders
          </Link>{' '}
          to confirm incoming POs from Indikartz, update dispatch status and upload invoices.
        </p>
      </section>
    </div>
  )
}
