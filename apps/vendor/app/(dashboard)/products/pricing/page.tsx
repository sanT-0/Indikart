import Link from 'next/link'
import { getVendorPriceRules } from '@/lib/api'
import { getVendorToken, requireDashboard } from '@/lib/session'

export const metadata = { title: 'Tier pricing' }

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  await requireDashboard()
  const token = await getVendorToken()
  const { saved, error } = await searchParams
  const data = token ? await getVendorPriceRules(token) : null
  const rules = data?.rules ?? []
  const products = data?.products ?? []

  return (
    <div className="space-y-6">
      <div>
        <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline">
          ← Products
        </Link>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">Tier pricing</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Wholesale and quantity tiers stay pending until Indikartz admin approves them.
        </p>
      </div>

      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Tier submitted for approval.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      ) : null}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load pricing rules.
        </p>
      )}

      <section className="rounded-2xl border border-border bg-white p-6">
        <h3 className="font-semibold">Add a tier</h3>
        {products.length > 0 ? (
          <form action="/api/price-rules" method="post" className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium sm:col-span-2">
              Product
              <select name="product_id" required className={field}>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title} ({product.prices.map((p) => `${p.currency.toUpperCase()} ${(p.amount / 100).toFixed(2)}`).join(' / ')})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Kind
              <select name="kind" className={field}>
                <option value="tier">Quantity tier</option>
                <option value="wholesale">Wholesale</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Min qty
              <input name="min_qty" type="number" min="1" required className={field} />
            </label>
            <label className="text-sm font-medium">
              Max qty (optional)
              <input name="max_qty" type="number" min="1" className={field} />
            </label>
            <label className="text-sm font-medium">
              Unit price
              <input name="unit_price" type="number" min="0.01" step="0.01" required className={field} />
            </label>
            <label className="text-sm font-medium">
              Currency
              <select name="currency_code" className={field}>
                <option value="inr">INR</option>
                <option value="usd">USD</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Buyers
              <select name="buyer_type" className={field}>
                <option value="all">All buyers</option>
                <option value="business">Business only</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Valid from
              <input name="valid_from" type="date" className={field} />
            </label>
            <label className="text-sm font-medium">
              Valid until
              <input name="valid_until" type="date" className={field} />
            </label>
            <div className="sm:col-span-3">
              <button className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                Submit tier for approval
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Add a product first.</p>
        )}
      </section>

      <section className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Product</th>
              <th className="p-4 font-medium">Qty</th>
              <th className="p-4 font-medium">Price</th>
              <th className="p-4 font-medium">Validity</th>
              <th className="p-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td className="p-4 font-medium">{rule.product_title ?? rule.product_id}</td>
                <td className="p-4">{rule.min_qty}{rule.max_qty != null ? `–${rule.max_qty}` : '+'} · {rule.buyer_type}</td>
                <td className="p-4">{rule.currency_code.toUpperCase()} {(Number(rule.unit_price) / 100).toFixed(2)}</td>
                <td className="p-4 text-xs text-muted-foreground">
                  {rule.valid_from ? rule.valid_from.slice(0, 10) : 'Always'}
                  {rule.valid_until ? ` → ${rule.valid_until.slice(0, 10)}` : ''}
                </td>
                <td className="p-4">
                  {rule.status}{rule.rejection_reason ? ` — ${rule.rejection_reason}` : ''}
                </td>
              </tr>
            ))}
            {rules.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No tiers submitted yet.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}
