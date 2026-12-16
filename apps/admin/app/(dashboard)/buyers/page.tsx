import { Badge } from '@indikart/ui'
import { getAdminBuyers } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Buyers' }

export default async function BuyersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('buyers')
  const { saved, error } = await searchParams
  const token = await requireToken()
  const data = await getAdminBuyers(token)
  const buyers = data?.buyers ?? []
  const canVerify = me.role === 'admin' || me.role === 'ops'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Buyers</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Individual and business buyer accounts. Approving a business profile unlocks wholesale
          pricing.
        </p>
      </div>

      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          {saved === 'approve' ? 'Business profile approved.' : 'Business profile rejected.'}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error === 'verify' ? 'Could not update the business profile.' : 'Invalid request.'}
        </p>
      ) : null}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load buyers.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Buyer</th>
              <th className="p-4 font-medium">Type</th>
              <th className="p-4 font-medium">Business profile</th>
              <th className="p-4 font-medium">Preferences</th>
              <th className="p-4 font-medium">Joined</th>
              {canVerify && <th className="p-4 font-medium">Verification</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {buyers.map((buyer) => (
              <tr key={buyer.id}>
                <td className="p-4">
                  <p className="font-medium">
                    {[buyer.first_name, buyer.last_name].filter(Boolean).join(' ') || '—'}
                  </p>
                  <p className="text-xs text-muted-foreground">{buyer.email}</p>
                </td>
                <td className="p-4">
                  <Badge variant={buyer.buyer_type === 'business' ? 'success' : 'secondary'}>
                    {buyer.buyer_type}
                  </Badge>
                </td>
                <td className="p-4">
                  {buyer.business ? (
                    <div className="space-y-1">
                      <p className="font-medium">{buyer.business.company_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          buyer.business.business_type,
                          buyer.business.country_code,
                          buyer.business.tax_id ? `Tax ${buyer.business.tax_id}` : null,
                          buyer.business.website,
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </p>
                      <Badge variant={buyer.business.verified ? 'success' : 'warning'}>
                        {buyer.business.verified ? 'verified' : 'pending'}
                      </Badge>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="p-4 text-xs text-muted-foreground">
                  {[buyer.preferred_country, buyer.preferred_currency].filter(Boolean).join(' · ') || '—'}
                </td>
                <td className="p-4 whitespace-nowrap text-muted-foreground">{date(buyer.created_at)}</td>
                {canVerify && (
                  <td className="p-4">
                    {buyer.business ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {!buyer.business.verified && (
                          <form action="/api/buyers/verify" method="post">
                            <input type="hidden" name="customer_id" value={buyer.id} />
                            <input type="hidden" name="action" value="approve" />
                            <button
                              type="submit"
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          </form>
                        )}
                        {buyer.business.verified && (
                          <form action="/api/buyers/verify" method="post" className="flex items-center gap-2">
                            <input type="hidden" name="customer_id" value={buyer.id} />
                            <input type="hidden" name="action" value="reject" />
                            <button
                              type="submit"
                              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
                            >
                              Revoke
                            </button>
                          </form>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">No business profile</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {buyers.length === 0 && (
              <tr>
                <td colSpan={canVerify ? 6 : 5} className="p-6 text-center text-muted-foreground">
                  No buyers yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
