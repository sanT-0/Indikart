import { getAdminPricing } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'

export const metadata = { title: 'Pricing' }

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const btn = 'rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700'

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('pricing')
  const token = await requireToken()
  const { saved, error } = await searchParams
  const data = await getAdminPricing(token)
  const canManage = me.role === 'admin' || me.role === 'ops'
  if (!data) {
    return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load pricing.</p>
  }
  const policy = data.policy ?? {}
  const vendorById = new Map(data.vendors.map((v) => [v.id, v.company_name]))
  const pending = data.rules.filter((r) => r.status === 'pending')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pricing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Wholesale and quantity tiers submitted by vendors go live only after approval.
        </p>
      </div>
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Saved.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      ) : null}

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Tier approval queue ({pending.length})</h2>
        <div className="mt-4 space-y-3">
          {pending.map((rule) => (
            <div key={rule.id} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{rule.product_title}</p>
                  <p className="text-xs text-muted-foreground">
                    {vendorById.get(rule.vendor_id ?? '') ?? 'Vendor'} · {rule.kind} · {rule.buyer_type} buyers · qty {rule.min_qty}
                    {rule.max_qty != null ? `–${rule.max_qty}` : '+'} · {rule.currency_code.toUpperCase()}{' '}
                    {(Number(rule.unit_price) / 100).toFixed(2)}
                    {rule.valid_from ? ` · from ${rule.valid_from.slice(0, 10)}` : ''}
                    {rule.valid_until ? ` · until ${rule.valid_until.slice(0, 10)}` : ''}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Base: {rule.base_prices.map((p) => `${p.currency.toUpperCase()} ${(p.amount / 100).toFixed(2)}`).join(', ') || '—'}
                </p>
              </div>
              {canManage && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <form action="/api/pricing" method="post">
                    <input type="hidden" name="intent" value="review-rule" />
                    <input type="hidden" name="rule_id" value={rule.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <button className={btn}>Approve</button>
                  </form>
                  <form action="/api/pricing" method="post" className="flex gap-2">
                    <input type="hidden" name="intent" value="review-rule" />
                    <input type="hidden" name="rule_id" value={rule.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <input name="reason" required placeholder="Rejection reason" className={field} />
                    <button className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Reject</button>
                  </form>
                </div>
              )}
            </div>
          ))}
          {pending.length === 0 && <p className="text-sm text-muted-foreground">No tiers waiting for approval.</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">All price rules ({data.rules.length})</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-2 font-medium">Product</th>
                <th className="p-2 font-medium">Qty</th>
                <th className="p-2 font-medium">Price</th>
                <th className="p-2 font-medium">Buyers</th>
                <th className="p-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.rules.map((rule) => (
                <tr key={rule.id}>
                  <td className="p-2">{rule.product_title}</td>
                  <td className="p-2">{rule.min_qty}{rule.max_qty != null ? `–${rule.max_qty}` : '+'}</td>
                  <td className="p-2">{rule.currency_code.toUpperCase()} {(Number(rule.unit_price) / 100).toFixed(2)}</td>
                  <td className="p-2">{rule.buyer_type} · {rule.kind}</td>
                  <td className="p-2">
                    {rule.status}{rule.rejection_reason ? ` — ${rule.rejection_reason}` : ''}
                  </td>
                </tr>
              ))}
              {data.rules.length === 0 && (
                <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">No price rules yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Global pricing policy</h2>
        <form action="/api/pricing" method="post" className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="intent" value="set-policy" />
          <label className="text-sm font-medium">Max discount %<input name="max_discount_pct" type="number" min="0" max="90" defaultValue={policy.max_discount_pct ?? 40} required className={field} /></label>
          <label className="text-sm font-medium">Max tiers per product<input name="tier_max_count" type="number" min="0" max="20" defaultValue={policy.tier_max_count ?? 5} required className={field} /></label>
          <label className="text-sm font-medium">Min tier quantity<input name="min_tier_qty" type="number" min="1" defaultValue={policy.min_tier_qty ?? 2} required className={field} /></label>
          <div className="space-y-2 pt-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="tiers_enabled" defaultChecked={policy.tiers_enabled !== false} /> Tier pricing enabled</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="negotiated_pricing_enabled" defaultChecked={policy.negotiated_pricing_enabled !== false} /> Negotiated pricing enabled</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="business_discount_requires_verification" defaultChecked={policy.business_discount_requires_verification !== false} /> Business discount requires verification</label>
          </div>
          {canManage && <div className="sm:col-span-2"><button className={btn}>Save policy</button></div>}
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Vendor pricing caps</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {data.vendors.map((vendor) => {
            const vp = data.vendor_policies.find((x) => x.vendor_id === vendor.id)
            return (
              <form key={vendor.id} action="/api/pricing" method="post" className="rounded-xl border border-border p-4">
                <input type="hidden" name="intent" value="set-vendor-policy" />
                <input type="hidden" name="vendor_id" value={vendor.id} />
                <p className="font-medium">{vendor.company_name}</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">Max discount %<input name="max_discount_pct" type="number" min="0" max="90" defaultValue={vp?.max_discount_pct ?? ''} placeholder="global" className={field} /></label>
                  <label className="text-xs font-medium">Max tiers<input name="tier_max_count" type="number" min="0" max="20" defaultValue={vp?.tier_max_count ?? ''} placeholder="global" className={field} /></label>
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-xs">
                  <label className="flex items-center gap-1"><input type="checkbox" name="can_offer_tiers" defaultChecked={vp?.can_offer_tiers !== false} /> Tiers</label>
                  <label className="flex items-center gap-1"><input type="checkbox" name="can_offer_rfq" defaultChecked={vp?.can_offer_rfq !== false} /> RFQ</label>
                  <label className="flex items-center gap-1"><input type="checkbox" name="can_negotiate" defaultChecked={vp?.can_negotiate !== false} /> Negotiate</label>
                </div>
                {canManage && <button className="mt-3 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted">Save caps</button>}
              </form>
            )
          })}
        </div>
      </section>
    </div>
  )
}
