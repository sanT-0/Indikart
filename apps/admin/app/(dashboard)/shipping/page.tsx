import { Badge } from '@indikart/ui'
import { getAdminShippingRules, getShippingProviders } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Shipping' }

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const btn = 'rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700'

const rupees = (paise: number | null | undefined) => (Number(paise ?? 0) / 100).toFixed(2)

function Msg({ error }: { error?: string }) {
  if (!error) return null
  let text = error
  try {
    text = decodeURIComponent(error)
  } catch {
    // Keep the raw message when it is not URI-encoded.
  }
  return (
    <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
      {text}
    </p>
  )
}

export default async function ShippingPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; provider_test?: string; provider_error?: string }>
}) {
  await requireArea('shipping')
  const token = await requireToken()
  const { saved, error, provider_test, provider_error } = await searchParams
  const data = await getAdminShippingRules(token)
  const providers = await getShippingProviders(token)

  if (!data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Shipping</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Per-country shipping, handling, duty and tax rules used by landed estimates and checkout.
          </p>
        </div>
        <Msg error="Could not load shipping rules." />
      </div>
    )
  }

  const rulesByCode = new Map(data.rules.map((rule) => [rule.country_code, rule]))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Shipping</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Per-country shipping, handling, duty and tax rules used by landed estimates and checkout.
          Fees are entered in INR; duty and tax are percentages of the product subtotal.
        </p>
      </div>

      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Shipping rule for {saved} saved.
        </p>
      ) : null}
      {provider_test ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Provider test passed: {provider_test}
        </p>
      ) : null}
      <Msg error={error} />
      <Msg error={provider_error} />

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Provider adapter test</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Runs the shipment provider drivers end to end (rates → label → tracking). The manual driver returns
          deterministic mocks; carrier adapters stay unavailable until owner credentials are configured.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {providers.map((provider) => (
            <Badge key={provider.name} variant={provider.configured ? 'success' : 'secondary'}>
              {provider.name}
              {provider.configured ? '' : ' (not configured)'}
            </Badge>
          ))}
        </div>
        <form action="/api/shipping/provider-test" method="post" className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end">
          <label className="text-xs sm:col-span-3">
            Provider
            <select name="provider" defaultValue="manual" className={field}>
              {providers.map((provider) => (
                <option key={provider.name} value={provider.name}>
                  {provider.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs sm:col-span-2">
            Country
            <input name="country_code" defaultValue="IN" required maxLength={2} className={field} />
          </label>
          <label className="text-xs sm:col-span-2">
            Weight (kg)
            <input name="weight_kg" type="number" min="0.1" step="0.1" defaultValue="1" required className={field} />
          </label>
          <label className="text-xs sm:col-span-3">
            Service level (optional)
            <select name="service_level" defaultValue="" className={field}>
              <option value="">All levels</option>
              <option value="express">express</option>
              <option value="standard">standard</option>
              <option value="economy">economy</option>
            </select>
          </label>
          <div className="sm:col-span-2">
            <button className={btn}>Run test</button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold">Destination rules ({data.rules.length} configured)</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Countries without a row use allowed with zero fees. Block a destination to stop checkout.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {data.countries.map((country) => {
            const rule = rulesByCode.get(country.code)
            const allowed = rule ? rule.is_allowed : true
            return (
              <div key={country.code} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {country.name}{' '}
                      <span className="font-mono text-xs text-muted-foreground">{country.code}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {country.currency_code} · {country.is_export_destination ? 'Export destination' : 'Domestic'} ·{' '}
                      {country.is_active ? 'Active' : 'Inactive'}
                      {rule?.updated_by ? ` · Updated by ${rule.updated_by} on ${date(rule.updated_at)}` : ''}
                    </p>
                  </div>
                  <Badge variant={allowed ? (rule ? 'success' : 'secondary') : 'error'}>
                    {allowed ? (rule ? 'Allowed' : 'Default allowed') : 'Blocked'}
                  </Badge>
                </div>

                <form action="/api/shipping" method="post" className="mt-3 grid gap-3 sm:grid-cols-12 sm:items-end">
                  <input type="hidden" name="country_code" value={country.code} />
                  <label className="text-xs sm:col-span-2">
                    Shipping fee (₹)
                    <input
                      name="shipping_fee"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      defaultValue={rupees(rule?.shipping_fee)}
                      className={field}
                    />
                  </label>
                  <label className="text-xs sm:col-span-2">
                    Handling fee (₹)
                    <input
                      name="handling_fee"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      defaultValue={rupees(rule?.handling_fee)}
                      className={field}
                    />
                  </label>
                  <label className="text-xs sm:col-span-1">
                    Duty %
                    <input
                      name="duty_pct"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                      defaultValue={rule?.duty_pct ?? 0}
                      className={field}
                    />
                  </label>
                  <label className="text-xs sm:col-span-1">
                    Tax %
                    <input
                      name="tax_pct"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                      defaultValue={rule?.tax_pct ?? 0}
                      className={field}
                    />
                  </label>
                  <label className="text-xs sm:col-span-1">
                    Min days
                    <input
                      name="min_days"
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={rule?.min_days ?? ''}
                      placeholder="Any"
                      className={field}
                    />
                  </label>
                  <label className="text-xs sm:col-span-1">
                    Max days
                    <input
                      name="max_days"
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={rule?.max_days ?? ''}
                      placeholder="Any"
                      className={field}
                    />
                  </label>
                  <label className="text-xs sm:col-span-3">
                    Blocked reason
                    <input
                      name="blocked_reason"
                      maxLength={200}
                      defaultValue={rule?.blocked_reason ?? ''}
                      placeholder="Shown when blocked"
                      className={field}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs sm:col-span-1">
                    <input type="checkbox" name="is_allowed" defaultChecked={allowed} />
                    Allowed
                  </label>
                  <div className="sm:col-span-12">
                    <button className={btn}>Save rule</button>
                  </div>
                </form>
              </div>
            )
          })}
          {data.countries.length === 0 && (
            <p className="text-sm text-muted-foreground">No countries configured. Add countries in Catalogue first.</p>
          )}
        </div>
      </section>
    </div>
  )
}
