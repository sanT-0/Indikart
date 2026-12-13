import { Badge, Button } from '@indikart/ui'
import { getAdminPayouts } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Payouts' }

export default async function PayoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ ran?: string; updated?: string; error?: string }>
}) {
  await requireArea('payouts')
  const token = await requireToken()
  const { ran, updated, error } = await searchParams
  const data = await getAdminPayouts(token, { limit: 100 })
  const payouts = data?.payouts ?? []
  const pendingTotal = payouts
    .filter((p) => p.status === 'pending' || p.status === 'processing')
    .reduce((sum, p) => sum + Number(p.net_amount ?? 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payouts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {payouts.length} payouts, {money(pendingTotal)} awaiting payment. Running a cycle
            settles every delivered order into one pending payout per vendor.
          </p>
        </div>
        <form action="/api/payouts/run" method="post">
          <Button type="submit">Run payout cycle</Button>
        </form>
      </div>

      {ran !== undefined && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {Number(ran) > 0
            ? `Settled ${ran} vendor${Number(ran) === 1 ? '' : 's'} into new pending payouts.`
            : 'Nothing new to settle — every delivered order is already in a payout.'}
        </p>
      )}
      {updated && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Payout updated.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error === '1' ? 'Could not update the payout. Please try again.' : error}
        </p>
      )}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load payouts. Please refresh.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[880px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Vendor</th>
              <th className="p-4 font-medium">Period</th>
              <th className="p-4 text-right font-medium">Gross</th>
              <th className="p-4 text-right font-medium">Commission</th>
              <th className="p-4 text-right font-medium">TDS</th>
              <th className="p-4 text-right font-medium">Net</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payouts.map((payout) => (
              <tr key={payout.id}>
                <td className="p-4 font-medium">{payout.vendor_name ?? payout.vendor_id}</td>
                <td className="p-4 whitespace-nowrap">
                  {date(payout.period_start)} – {date(payout.period_end)}
                </td>
                <td className="p-4 text-right">{money(payout.gross_amount)}</td>
                <td className="p-4 text-right">{money(payout.commission_amount)}</td>
                <td className="p-4 text-right">{money(payout.tds_amount)}</td>
                <td className="p-4 text-right font-semibold">{money(payout.net_amount)}</td>
                <td className="p-4">
                  <Badge variant={payout.status === 'completed' ? 'success' : 'warning'}>
                    {payout.status}
                  </Badge>
                </td>
                <td className="p-4 text-right">
                  {payout.status === 'pending' && (
                    <form action="/api/payouts/status" method="post" className="flex justify-end gap-2">
                      <input type="hidden" name="id" value={payout.id} />
                      <input type="hidden" name="status" value="completed" />
                      <Button type="submit" size="sm" variant="success">
                        Mark paid
                      </Button>
                    </form>
                  )}
                  {payout.status === 'completed' && (
                    <span className="text-xs text-muted-foreground">
                      {payout.completed_at ? date(payout.completed_at) : ''}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {payouts.length === 0 && (
              <tr>
                <td colSpan={8} className="p-6 text-center text-muted-foreground">
                  No payouts yet. Run a cycle after orders are marked delivered.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
