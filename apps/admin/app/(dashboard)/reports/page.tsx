import { Badge } from '@indikart/ui'
import { getAdminReconciliation, getAdminReports } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, dateTime, money } from '@/lib/format'

export const metadata = { title: 'Reports' }

const pct = (value: number) => `${value.toFixed(2)}%`

export default async function ReportsPage() {
  await requireArea('reports')
  const token = await requireToken()
  const [data, reconciliation] = await Promise.all([
    getAdminReports(token),
    getAdminReconciliation(token),
  ])

  if (!data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load reports. Please refresh.
        </p>
      </div>
    )
  }

  const { marketplace, merchant_exporter: merchant } = data
  const payoutStatuses = Object.entries(marketplace.payouts_by_status)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Marketplace commission and merchant-exporter margin ledgers, generated {dateTime(data.generated_at)}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Export CSV</span>
          {(
            [
              ['summary', 'Summary'],
              ['ledger', 'Settlement ledger'],
              ['adjustments', 'Adjustments'],
              ['payouts', 'Payouts'],
              ['merchant_orders', 'Merchant orders'],
            ] as const
          ).map(([dataset, label]) => (
            <a
              key={dataset}
              href={`/api/reports/csv?dataset=${dataset}`}
              className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold hover:border-brand-400"
            >
              {label}
            </a>
          ))}
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Marketplace orders</p>
          <p className="mt-2 text-2xl font-bold">{data.models.marketplace}</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Merchant-exporter orders</p>
          <p className="mt-2 text-2xl font-bold">{data.models.merchant_exporter}</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Unassigned</p>
          <p className="mt-2 text-2xl font-bold">{data.models.unassigned}</p>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Marketplace commission report</h2>
          <p className="text-sm text-muted-foreground">
            Sales, commission, TDS and net payable across completed and reversed ledger lines.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Sales" value={money(marketplace.sales_amount)} />
          <Metric label="Commission" value={money(marketplace.commission_total)} />
          <Metric label="TDS" value={money(marketplace.tds_total)} />
          <Metric
            label="Adjusted net payable"
            value={money(marketplace.adjusted_net_payable)}
            hint={`Ledger ${money(marketplace.ledger_net_total)} · clawbacks ${money(marketplace.settlement_adjustments)}`}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-white p-5">
            <h3 className="font-semibold">Payouts by status</h3>
            {payoutStatuses.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No payouts yet.</p>
            ) : (
              <dl className="mt-3 space-y-2 text-sm">
                {payoutStatuses.map(([status, row]) => (
                  <div key={status} className="flex items-center justify-between gap-3">
                    <dt className="capitalize">
                      {status} <span className="text-muted-foreground">({row.count})</span>
                    </dt>
                    <dd className="font-medium">{money(row.net)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-white p-5">
            <h3 className="font-semibold">Refunds</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt>Marketplace refunds processed</dt>
                <dd className="font-medium">{money(marketplace.refunds_processed_total)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Merchant-exporter refunds processed</dt>
                <dd className="font-medium">{money(merchant.refunds_processed_total)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Merchant-exporter margin report</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Revenue" value={money(merchant.revenue)} />
          <Metric
            label="Supplier cost"
            value={money(merchant.supplier_cost)}
            hint={`POs total ${money(merchant.purchase_orders_total)}`}
          />
          <Metric
            label="Expenses & refunds"
            value={money(
              merchant.shipping_expense +
                merchant.handling_expense +
                merchant.other_expenses +
                merchant.refunds
            )}
            hint={`Freight ${money(merchant.shipping_expense)} · handling ${money(merchant.handling_expense)} · other ${money(merchant.other_expenses)} · refunds ${money(merchant.refunds)}`}
          />
          <Metric
            label="Gross margin"
            value={money(merchant.gross_margin)}
            hint={`${pct(merchant.margin_pct)} across ${merchant.orders} orders`}
          />
        </div>
        {Object.keys(merchant.purchase_orders_by_status).length > 0 && (
          <p className="text-sm text-muted-foreground">
            Supplier POs:{' '}
            {Object.entries(merchant.purchase_orders_by_status)
              .map(([status, count]) => `${status} ${count}`)
              .join(' · ')}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Merchant-exporter orders</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium">Buyer</th>
                <th className="p-4 text-right font-medium">Revenue</th>
                <th className="p-4 text-right font-medium">Supplier cost</th>
                <th className="p-4 text-right font-medium">Expenses + refunds</th>
                <th className="p-4 text-right font-medium">Gross margin</th>
                <th className="p-4 text-right font-medium">Margin %</th>
                <th className="p-4 font-medium">Computed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {merchant.orders_detail.map((row) => (
                <tr key={row.order_id}>
                  <td className="p-4 font-mono text-xs">#{row.display_id ?? row.order_id}</td>
                  <td className="p-4">{row.email ?? '—'}</td>
                  <td className="p-4 text-right">{money(row.revenue, row.currency_code)}</td>
                  <td className="p-4 text-right">{money(row.supplier_cost, row.currency_code)}</td>
                  <td className="p-4 text-right">
                    {money(
                      row.shipping_expense + row.handling_expense + row.other_expenses + row.refunds,
                      row.currency_code
                    )}
                  </td>
                  <td className="p-4 text-right font-semibold">
                    {money(row.gross_margin, row.currency_code)}
                  </td>
                  <td className="p-4 text-right">{pct(row.margin_pct)}</td>
                  <td className="p-4 whitespace-nowrap">{row.computed_at ? date(row.computed_at) : '—'}</td>
                </tr>
              ))}
              {merchant.orders_detail.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-muted-foreground">
                    No merchant-exporter orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Marketplace settlement ledger</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium">Vendor</th>
                <th className="p-4 text-right font-medium">Sale</th>
                <th className="p-4 text-right font-medium">Commission</th>
                <th className="p-4 text-right font-medium">TDS</th>
                <th className="p-4 text-right font-medium">Net</th>
                <th className="p-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {marketplace.ledger.map((row) => (
                <tr key={row.id}>
                  <td className="p-4 font-mono text-xs">#{row.display_id ?? row.order_id}</td>
                  <td className="p-4">{row.vendor_name ?? row.vendor_id}</td>
                  <td className="p-4 text-right">{money(row.sale_amount, row.currency_code)}</td>
                  <td className="p-4 text-right">{money(row.commission_amount, row.currency_code)}</td>
                  <td className="p-4 text-right">{money(row.tds_amount, row.currency_code)}</td>
                  <td className="p-4 text-right font-semibold">{money(row.net_amount, row.currency_code)}</td>
                  <td className="p-4">
                    <Badge variant={row.status === 'settled' ? 'success' : row.status === 'reversed' ? 'error' : 'warning'}>
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
              {marketplace.ledger.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-muted-foreground">
                    No marketplace ledger rows yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {marketplace.settlement_adjustments_list.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Settlement adjustments</h2>
          <div className="overflow-x-auto rounded-2xl border border-border bg-white">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="p-4 font-medium">Vendor</th>
                  <th className="p-4 font-medium">Order</th>
                  <th className="p-4 text-right font-medium">Amount</th>
                  <th className="p-4 font-medium">Reason</th>
                  <th className="p-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {marketplace.settlement_adjustments_list.map((row) => (
                  <tr key={row.id}>
                    <td className="p-4">{row.vendor_name ?? row.vendor_id}</td>
                    <td className="p-4 font-mono text-xs">
                      {row.order_id ? `#${row.order_id.slice(0, 10)}` : '—'}
                    </td>
                    <td className="p-4 text-right font-semibold">{money(row.amount)}</td>
                    <td className="p-4">{row.reason}</td>
                    <td className="p-4 whitespace-nowrap">{date(row.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Finance reconciliation</h2>
            <p className="text-sm text-muted-foreground">
              Cross-checks captured payments, refunds, payout ledgers and clawback adjustments.
              {reconciliation ? ` Generated ${dateTime(reconciliation.generated_at)}.` : ''}
            </p>
          </div>
          {reconciliation && (
            <Badge variant={reconciliation.ok ? 'success' : reconciliation.summary.errors > 0 ? 'error' : 'warning'}>
              {reconciliation.ok
                ? 'All checks passed'
                : `${reconciliation.summary.errors} error${reconciliation.summary.errors === 1 ? '' : 's'} · ${reconciliation.summary.warnings} warning${reconciliation.summary.warnings === 1 ? '' : 's'}`}
            </Badge>
          )}
        </div>

        {!reconciliation ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
            Could not load the reconciliation report. Please refresh.
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Metric
                label="Captured payments"
                value={money(reconciliation.summary.captured_amount)}
                hint={`${reconciliation.summary.payment_records} records · ${reconciliation.summary.orders} orders`}
              />
              <Metric
                label="Processed refunds"
                value={money(reconciliation.summary.refunds_processed_total)}
                hint={`${reconciliation.summary.refunds_in_progress} in progress`}
              />
              <Metric
                label="Pending clawbacks"
                value={money(reconciliation.summary.pending_adjustments_total)}
                hint={`${reconciliation.summary.pending_adjustments_count} adjustment${reconciliation.summary.pending_adjustments_count === 1 ? '' : 's'} · applied on next payout`}
              />
              <Metric
                label="Payouts & webhooks"
                value={`${reconciliation.summary.payouts} payouts`}
                hint={`${reconciliation.summary.pending_payouts} pending · ${reconciliation.summary.unmatched_webhooks} unmatched webhook${reconciliation.summary.unmatched_webhooks === 1 ? '' : 's'}`}
              />
            </div>

            {reconciliation.issues.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-border bg-white">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="p-4 font-medium">Severity</th>
                      <th className="p-4 font-medium">Check</th>
                      <th className="p-4 font-medium">Reference</th>
                      <th className="p-4 font-medium">Detail</th>
                      <th className="p-4 text-right font-medium">Expected</th>
                      <th className="p-4 text-right font-medium">Actual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {reconciliation.issues.map((issue, index) => (
                      <tr key={`${issue.code}-${index}`}>
                        <td className="p-4">
                          <Badge variant={issue.severity === 'error' ? 'error' : 'warning'}>
                            {issue.severity}
                          </Badge>
                        </td>
                        <td className="p-4 font-mono text-[11px]">{issue.code}</td>
                        <td className="p-4 text-xs">
                          {issue.display_id != null
                            ? `#${issue.display_id}`
                            : issue.payout_id ?? issue.refund_id ?? issue.order_id ?? '—'}
                          {issue.vendor_name && (
                            <div className="text-[11px] text-muted-foreground">{issue.vendor_name}</div>
                          )}
                        </td>
                        <td className="p-4 text-muted-foreground">{issue.message}</td>
                        <td className="p-4 text-right whitespace-nowrap">
                          {issue.expected != null ? money(issue.expected) : '—'}
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          {issue.actual != null ? money(issue.actual) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reconciliation.pending_adjustments.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-border bg-white">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="p-4 font-medium">Pending clawback · vendor</th>
                      <th className="p-4 font-medium">Order</th>
                      <th className="p-4 font-medium">Reason</th>
                      <th className="p-4 text-right font-medium">Amount</th>
                      <th className="p-4 font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {reconciliation.pending_adjustments.map((row) => (
                      <tr key={row.id}>
                        <td className="p-4">{row.vendor_name ?? row.vendor_id}</td>
                        <td className="p-4 font-mono text-xs">{row.order_id ? `#${row.order_id.slice(0, 10)}` : '—'}</td>
                        <td className="p-4 text-xs text-muted-foreground">{row.reason}</td>
                        <td className="p-4 text-right font-semibold">{money(row.amount)}</td>
                        <td className="p-4 whitespace-nowrap text-xs">{row.created_at ? date(row.created_at) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reconciliation.unmatched_webhooks.length > 0 && (
              <details className="rounded-2xl border border-border bg-white p-4">
                <summary className="cursor-pointer text-sm font-medium">
                  Unmatched processed webhooks ({reconciliation.unmatched_webhooks.length})
                </summary>
                <ul className="mt-3 space-y-1 font-mono text-[11px] text-muted-foreground">
                  {reconciliation.unmatched_webhooks.map((event) => (
                    <li key={event.id}>
                      {event.provider} · {event.type} · {event.event_id}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
