import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Payouts' }

export default async function PayoutsPage() {
  const { stats, pending_payouts } = await requireDashboard()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payouts</h1>
        <p className="mt-1 text-sm text-muted-foreground">{stats.pending_payouts > 0 ? stats.pending_payouts : 'No'} pending payouts.</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Vendor</th>
              <th className="p-4 font-medium">Period</th>
              <th className="p-4 text-right font-medium">Gross</th>
              <th className="p-4 text-right font-medium">Commission</th>
              <th className="p-4 text-right font-medium">TDS</th>
              <th className="p-4 text-right font-medium">Net</th>
              <th className="p-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pending_payouts.map((payout) => (
              <tr key={payout.id}>
                <td className="p-4 font-medium">{payout.vendor_name}</td>
                <td className="p-4 whitespace-nowrap">{date(payout.period_start)} – {date(payout.period_end)}</td>
                <td className="p-4 text-right">{money(payout.gross_amount)}</td>
                <td className="p-4 text-right">{money(payout.commission_amount)}</td>
                <td className="p-4 text-right">{money(payout.tds_amount)}</td>
                <td className="p-4 text-right font-semibold">{money(payout.net_amount)}</td>
                <td className="p-4">
                  <Badge variant={payout.status === 'completed' ? 'success' : 'warning'}>
                    {payout.status}
                  </Badge>
                </td>
              </tr>
            ))}
            {pending_payouts.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">No pending payouts.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}