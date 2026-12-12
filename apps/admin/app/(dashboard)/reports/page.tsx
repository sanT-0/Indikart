import { requireDashboard } from '@/lib/session'

export const metadata = { title: 'Reports' }

export default async function ReportsPage() {
  await requireDashboard()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">Business intelligence and exportable reports.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white p-6">
          <h3 className="font-semibold">Revenue report</h3>
          <p className="mt-2 text-sm text-muted-foreground">Daily, weekly, monthly revenue trends with currency breakdown.</p>
          <button className="mt-4 text-sm font-medium text-brand-600 hover:underline">Generate →</button>
        </div>
        <div className="rounded-2xl border border-border bg-white p-6">
          <h3 className="font-semibold">Vendor performance</h3>
          <p className="mt-2 text-sm text-muted-foreground">Orders, revenue, fulfillment rate, and ratings per vendor.</p>
          <button className="mt-4 text-sm font-medium text-brand-600 hover:underline">Generate →</button>
        </div>
        <div className="rounded-2xl border border-border bg-white p-6">
          <h3 className="font-semibold">Payout reconciliation</h3>
          <p className="mt-2 text-sm text-muted-foreground">Gross, commission, TDS, and net amounts per period.</p>
          <button className="mt-4 text-sm font-medium text-brand-600 hover:underline">Generate →</button>
        </div>
        <div className="rounded-2xl border border-border bg-white p-6">
          <h3 className="font-semibold">Export compliance</h3>
          <p className="mt-2 text-sm text-muted-foreground">HS codes, licenses, and documentation status for export orders.</p>
          <button className="mt-4 text-sm font-medium text-brand-600 hover:underline">Generate →</button>
        </div>
      </div>
    </div>
  )
}