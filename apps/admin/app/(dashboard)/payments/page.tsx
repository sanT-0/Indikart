import { Badge } from '@indikart/ui'
import { getAdminPayments } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Payments' }

const rupees = (paise: number | null | undefined) =>
  paise === null || paise === undefined ? '—' : `₹${(Number(paise) / 100).toLocaleString('en-IN')}`

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary' | 'warning'> = {
  captured: 'success',
  failed: 'error',
  pending: 'warning',
  requires_payment: 'secondary',
  refunded: 'secondary',
  partially_refunded: 'warning',
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; retry_error?: string; retry_ok?: string }>
}) {
  await requireArea('payments')
  const token = await requireToken()
  const { status, retry_error, retry_ok } = await searchParams
  const data = await getAdminPayments(token, status)
  const rows = data?.payments ?? []
  const webhookEvents = data?.recent_webhook_events ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Payment records and provider webhooks. The manual dev provider captures immediately; COD stays
          pending until delivery; Stripe and Razorpay records move through signed webhooks once credentials exist.
        </p>
      </div>

      {retry_ok ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Payment {retry_ok} re-issued.
        </p>
      ) : null}
      {retry_error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {retry_error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {['', 'requires_payment', 'pending', 'captured', 'failed', 'refunded', 'partially_refunded'].map((value) => (
          <a
            key={value || 'all'}
            href={value ? `/payments?status=${value}` : '/payments'}
            className={`rounded-full border px-3 py-1 text-xs ${
              (status ?? '') === value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-border bg-white text-muted-foreground hover:border-brand-300'
            }`}
          >
            {value || 'All'}
          </a>
        ))}
      </div>

      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load payments.
        </p>
      )}

      {data && rows.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No payment records{status ? ` with status "${status}"` : ''} yet. Records appear when orders are placed
          (manual/COD) or when provider webhooks arrive.
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">When</th>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium">Provider</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Order total</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Detail</th>
                <th className="p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="p-4 whitespace-nowrap text-xs text-muted-foreground">{date(row.created_at)}</td>
                  <td className="p-4">
                    <a href={`/orders/${row.order_id}`} className="font-medium text-brand-700 hover:underline">
                      #{row.order_display_id ?? row.order_id.slice(-6)}
                    </a>
                    {row.buyer_email && (
                      <div className="text-[11px] text-muted-foreground">{row.buyer_email}</div>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="text-xs font-medium">{row.provider}</div>
                    <div className="max-w-[160px] truncate font-mono text-[11px] text-muted-foreground" title={row.provider_reference ?? ''}>
                      {row.provider_reference ?? '—'}
                    </div>
                  </td>
                  <td className="p-4 whitespace-nowrap font-medium">{rupees(row.amount)}</td>
                  <td className="p-4 whitespace-nowrap text-muted-foreground">
                    {rupees(row.order_total)}
                    {row.reconciled === false && (
                      <span className="ml-1 text-[11px] text-amber-600" title="Captured amount differs from order total">⚠</span>
                    )}
                  </td>
                  <td className="p-4">
                    <Badge variant={STATUS_VARIANT[row.status] ?? 'secondary'}>{row.status}</Badge>
                  </td>
                  <td className="p-4 max-w-[220px]">
                    {row.failure_reason ? (
                      <span className="text-xs text-red-600" title={row.failure_reason}>
                        {row.failure_reason.slice(0, 100)}
                      </span>
                    ) : row.captured_at ? (
                      <span className="text-xs text-muted-foreground">captured {date(row.captured_at)}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    {row.status === 'failed' && (
                      <form action="/api/payments/retry" method="post">
                        <input type="hidden" name="id" value={row.id} />
                        <button className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:border-brand-400">
                          Retry
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {webhookEvents.length > 0 && (
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="font-semibold">Recent webhook events</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Idempotency ledger — duplicate provider deliveries are recorded as <code>duplicate</code> and skipped.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="p-2 font-medium">When</th>
                  <th className="p-2 font-medium">Provider</th>
                  <th className="p-2 font-medium">Event</th>
                  <th className="p-2 font-medium">Type</th>
                  <th className="p-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {webhookEvents.map((event: any) => (
                  <tr key={event.id}>
                    <td className="p-2 whitespace-nowrap text-xs text-muted-foreground">{date(event.created_at)}</td>
                    <td className="p-2 text-xs">{event.provider}</td>
                    <td className="p-2 max-w-[220px] truncate font-mono text-[11px]" title={event.event_id}>
                      {event.event_id}
                    </td>
                    <td className="p-2 text-xs">{event.type}</td>
                    <td className="p-2">
                      <Badge
                        variant={
                          event.status === 'processed'
                            ? 'success'
                            : event.status === 'failed'
                              ? 'error'
                              : 'secondary'
                        }
                      >
                        {event.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
