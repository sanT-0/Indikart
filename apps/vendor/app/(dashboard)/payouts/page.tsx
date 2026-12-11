import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Payouts' }

export default async function PayoutsPage() {
  const { payouts } = await requireDashboard()
  const paid = payouts
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + Number(p.net_amount ?? 0), 0)
  const pending = payouts
    .filter((p) => p.status === 'pending' || p.status === 'processing')
    .reduce((sum, p) => sum + Number(p.net_amount ?? 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payouts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Net amount after commission, TDS and shipping deductions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-sm text-muted-foreground">Paid out</p>
          <p className="mt-2 text-2xl font-bold">{money(paid)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-sm text-muted-foreground">Pending</p>
          <p className="mt-2 text-2xl font-bold">{money(pending)}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Period</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">Gross</th>
              <th className="p-4 text-right font-medium">Commission</th>
              <th className="p-4 text-right font-medium">TDS</th>
              <th className="p-4 text-right font-medium">Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payouts.map((payout) => (
              <tr key={payout.id}>
                <td className="p-4 whitespace-nowrap">
                  {date(payout.period_start)} – {date(payout.period_end)}
                </td>
                <td className="p-4">
                  <Badge
                    variant={
                      payout.status === 'completed'
                        ? 'success'
                        : payout.status === 'failed'
                          ? 'error'
                          : 'warning'
                    }
                  >
                    {payout.status}
                  </Badge>
                </td>
                <td className="p-4 text-right">{money(payout.gross_amount)}</td>
                <td className="p-4 text-right">{money(payout.commission_amount)}</td>
                <td className="p-4 text-right">{money(payout.tds_amount)}</td>
                <td className="p-4 text-right font-semibold">{money(payout.net_amount)}</td>
              </tr>
            ))}
            {payouts.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted-foreground">
                  No payouts yet. They appear here once a payout is generated.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
