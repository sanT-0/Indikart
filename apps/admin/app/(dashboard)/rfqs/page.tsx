import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { getAdminRfqs, type AdminRfqSummary } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'RFQ desk' }

const STATUSES = [
  '',
  'submitted',
  'in_review',
  'quoted',
  'negotiating',
  'accepted',
  'rejected',
  'expired',
  'converted',
  'cancelled',
]

function statusVariant(status: string): 'success' | 'warning' | 'error' | 'secondary' {
  if (status === 'converted' || status === 'accepted') return 'success'
  if (status === 'expired' || status === 'rejected' || status === 'cancelled') return 'error'
  if (status === 'quoted' || status === 'negotiating' || status === 'in_review') return 'warning'
  return 'secondary'
}

export default async function AdminRfqsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; saved?: string; error?: string }>
}) {
  const me = await requireArea('rfqs')
  const token = await requireToken()
  const { status = '', saved, error } = await searchParams
  const data = await getAdminRfqs(token, status || undefined)
  const rfqs: AdminRfqSummary[] = data?.rfqs ?? []
  const canManage = me.role === 'admin' || me.role === 'ops'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">RFQ desk</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            All buyer quotation requests, seller assignment, on-behalf quotes, overrides and expiry.
          </p>
        </div>
        {canManage && (
          <form action="/api/rfqs" method="post">
            <input type="hidden" name="intent" value="expire" />
            <button className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold hover:bg-muted">
              Run expiry sweep
            </button>
          </form>
        )}
      </div>

      {saved && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          {saved === 'expired' ? 'Expiry sweep complete.' : 'Saved.'}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      )}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load RFQs.
        </p>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        {STATUSES.map((value) => (
          <Link
            key={value || 'all'}
            href={value ? `/rfqs?status=${value}` : '/rfqs'}
            className={`rounded-full border px-3 py-1.5 font-medium ${
              status === value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-border bg-white text-muted-foreground hover:bg-muted'
            }`}
          >
            {value || 'all'}
          </Link>
        ))}
      </div>

      {data && rfqs.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No RFQs match this filter.
        </div>
      )}

      {rfqs.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[1040px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">RFQ</th>
                <th className="p-4 font-medium">Buyer</th>
                <th className="p-4 font-medium">Destination</th>
                <th className="p-4 font-medium">Items</th>
                <th className="p-4 font-medium">Latest quote</th>
                <th className="p-4 font-medium">Assigned</th>
                <th className="p-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rfqs.map((rfq) => (
                <tr key={rfq.id} className="align-top">
                  <td className="p-4">
                    <Link href={`/rfqs/${rfq.id}`} className="font-mono text-xs font-semibold text-brand-600 hover:underline">
                      {rfq.number}
                    </Link>
                    <p className="mt-1 whitespace-nowrap text-xs text-muted-foreground">{date(rfq.created_at)}</p>
                    {rfq.path_reason && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">path: {rfq.path_reason}</p>
                    )}
                  </td>
                  <td className="p-4">
                    <p className="font-medium">{rfq.company_name ?? rfq.contact_name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">
                      {rfq.contact_email} · {rfq.buyer_type}
                    </p>
                  </td>
                  <td className="p-4">
                    {rfq.destination_country}
                    {rfq.incoterms ? <p className="text-xs text-muted-foreground">{rfq.incoterms}</p> : null}
                  </td>
                  <td className="p-4">
                    <ul className="space-y-1 text-xs">
                      {rfq.items.map((item) => (
                        <li key={item.id}>
                          {item.title} × {item.quantity}
                          {item.vendor_name ? (
                            <span className="block text-muted-foreground">{item.vendor_name}</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    {rfq.latest_quotation ? (
                      <>
                        v{rfq.latest_quotation.version} · {money(rfq.latest_quotation.total_inr, 'inr')}
                        <p className="text-xs text-muted-foreground">
                          {rfq.latest_quotation.status} · {rfq.latest_quotation.vendor_name ?? '—'}
                        </p>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not quoted</span>
                    )}
                  </td>
                  <td className="p-4 text-xs">
                    {rfq.assigned_vendor_name ?? '—'}
                    {rfq.assigned_user_id ? (
                      <p className="font-mono text-[11px] text-muted-foreground">
                        user {rfq.assigned_user_id}
                      </p>
                    ) : null}
                  </td>
                  <td className="p-4">
                    <Badge variant={statusVariant(rfq.status)}>{rfq.status}</Badge>
                    {rfq.converted_order_id && (
                      <Link
                        href={`/orders/${rfq.converted_order_id}`}
                        className="mt-1 block text-xs text-brand-600 underline"
                      >
                        View order
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
