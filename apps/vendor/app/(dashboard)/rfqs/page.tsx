import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { getVendorRfqs, type VendorRfqSummary } from '@/lib/api'
import { getVendorToken } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'RFQ inbox' }

function statusVariant(status: string): 'success' | 'warning' | 'error' | 'secondary' {
  if (status === 'converted' || status === 'accepted') return 'success'
  if (status === 'expired' || status === 'rejected' || status === 'cancelled') return 'error'
  if (status === 'quoted' || status === 'negotiating' || status === 'in_review') return 'warning'
  return 'secondary'
}

export default async function RfqsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const token = await getVendorToken()
  const data = token ? await getVendorRfqs(token) : null
  const rfqs: VendorRfqSummary[] = data?.rfqs ?? []
  const { error } = await searchParams

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">RFQ inbox</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Buyers requesting a quotation for your products. Reply with prices, validity, delivery
          estimate and incoterms; revisions are versioned automatically.
        </p>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      )}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load your RFQ inbox.
        </p>
      )}
      {data && rfqs.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No quotation requests for your products yet.
        </div>
      )}

      {rfqs.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">RFQ</th>
                <th className="p-4 font-medium">Buyer</th>
                <th className="p-4 font-medium">Destination</th>
                <th className="p-4 font-medium">Your items</th>
                <th className="p-4 font-medium">Latest quote</th>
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
                    <p className="mt-1 whitespace-nowrap text-xs text-muted-foreground">
                      {date(rfq.created_at)}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium">{rfq.company_name ?? 'Individual buyer'}</p>
                    <p className="text-xs text-muted-foreground">{rfq.contact_email}</p>
                  </td>
                  <td className="p-4">
                    {rfq.destination_country}
                    {rfq.destination_city ? ` · ${rfq.destination_city}` : ''}
                    {rfq.incoterms ? (
                      <p className="text-xs text-muted-foreground">{rfq.incoterms}</p>
                    ) : null}
                  </td>
                  <td className="p-4">
                    <ul className="space-y-1 text-xs">
                      {rfq.items.map((item) => (
                        <li key={item.id}>
                          {item.title} × {item.quantity} {item.unit_code}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    {rfq.latest_quotation ? (
                      <>
                        v{rfq.latest_quotation.version} · {money(rfq.latest_quotation.total_inr, 'inr')}
                        <p className="text-xs text-muted-foreground">{rfq.latest_quotation.status}</p>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not quoted</span>
                    )}
                  </td>
                  <td className="p-4">
                    <Badge variant={statusVariant(rfq.status)}>{rfq.status}</Badge>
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
