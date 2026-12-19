import { getAdminCatalogue } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'

export const metadata = { title: 'Catalogue' }

const field = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const btn = 'rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700'
const btnGhost = 'rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted'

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

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('catalogue')
  const token = await requireToken()
  const { saved, error } = await searchParams
  const data = await getAdminCatalogue(token)
  const canManage = me.role === 'admin' || me.role === 'ops'
  if (!data) return <Msg error="Could not load the catalogue." />

  const destinations = data.countries.filter((c) => c.is_export_destination)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Catalogue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Countries, currencies, units of measure and categories. Changes apply without a deploy.
        </p>
      </div>
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Catalogue saved.
        </p>
      ) : null}
      <Msg error={error} />

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Countries ({data.countries.length})</h2>
        <div className="mt-4 space-y-3">
          {data.countries.map((c) => (
            <div key={c.code} className="rounded-xl border border-border p-3">
              <form action="/api/catalogue" method="post" className="grid gap-2 sm:grid-cols-12 sm:items-end">
                <input type="hidden" name="entity" value="country" />
                <input type="hidden" name="action" value="upsert" />
                <input type="hidden" name="checkbox_form" value="1" />
                <input type="hidden" name="code" value={c.code} />
                <label className="text-xs sm:col-span-1">Code<input name="code" value={c.code} disabled className={`${field} mt-1 bg-muted`} /></label>
                <label className="text-xs sm:col-span-2">Name<input name="name" defaultValue={c.name} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Currency<input name="currency_code" defaultValue={c.currency_code} required maxLength={3} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Dial<input name="dial_code" defaultValue={c.dial_code ?? ''} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Ship min<input name="default_shipping_min_days" type="number" min="0" defaultValue={c.default_shipping_min_days ?? ''} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Ship max<input name="default_shipping_max_days" type="number" min="0" defaultValue={c.default_shipping_max_days ?? ''} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-2">Duty text<input name="duty_display_text" defaultValue={c.duty_display_text ?? ''} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Sort<input name="sort_order" type="number" min="0" defaultValue={c.sort_order} className={`${field} mt-1`} /></label>
                <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked={c.is_active} /> Active</label>
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_export_destination" defaultChecked={c.is_export_destination} /> Export</label>
                  {canManage && <button className={btn}>Save</button>}
                </div>
              </form>
              {canManage && (
                <form action="/api/catalogue" method="post" className="mt-2">
                  <input type="hidden" name="entity" value="country" />
                  <input type="hidden" name="action" value="delete" />
                  <input type="hidden" name="code" value={c.code} />
                  <button className="text-xs text-red-600 hover:underline">Delete {c.code}</button>
                </form>
              )}
            </div>
          ))}
        </div>
        {canManage && (
          <form action="/api/catalogue" method="post" className="mt-4 grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-12 sm:items-end">
            <input type="hidden" name="entity" value="country" />
            <input type="hidden" name="action" value="upsert" />
            <input type="hidden" name="checkbox_form" value="1" />
            <label className="text-xs sm:col-span-1">Code<input name="code" required maxLength={2} placeholder="DE" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Name<input name="name" required placeholder="Germany" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Currency<input name="currency_code" required maxLength={3} placeholder="EUR" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Dial<input name="dial_code" placeholder="+49" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Ship min<input name="default_shipping_min_days" type="number" min="0" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Ship max<input name="default_shipping_max_days" type="number" min="0" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Duty text<input name="duty_display_text" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Sort<input name="sort_order" type="number" min="0" defaultValue={10} className={`${field} mt-1`} /></label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked /> Active</label>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_export_destination" defaultChecked /> Export</label>
              <button className={btn}>Add country</button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Currencies ({data.currencies.length})</h2>
        <div className="mt-4 space-y-3">
          {data.currencies.map((c) => (
            <div key={c.code} className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-3">
              <form action="/api/catalogue" method="post" className="grid flex-1 gap-2 sm:grid-cols-12 sm:items-end">
                <input type="hidden" name="entity" value="currency" />
                <input type="hidden" name="action" value="upsert" />
                <input type="hidden" name="checkbox_form" value="1" />
                <input type="hidden" name="code" value={c.code} />
                <label className="text-xs sm:col-span-1">Code<input value={c.code} disabled className={`${field} mt-1 bg-muted`} /></label>
                <label className="text-xs sm:col-span-3">Name<input name="name" defaultValue={c.name} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Symbol<input name="symbol" defaultValue={c.symbol} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-2">Rate to INR<input name="rate_to_inr" type="number" step="0.0001" min="0.0001" defaultValue={Number(c.rate_to_inr)} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-2">Source<input name="rate_source" defaultValue={c.rate_source} className={`${field} mt-1`} /></label>
                <div className="flex items-center gap-3 sm:col-span-3">
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked={c.is_active} /> Active</label>
                  {canManage && <button className={btn}>Save</button>}
                </div>
              </form>
              {canManage && (
                <form action="/api/catalogue" method="post">
                  <input type="hidden" name="entity" value="currency" />
                  <input type="hidden" name="action" value="delete" />
                  <input type="hidden" name="code" value={c.code} />
                  <button className="text-xs text-red-600 hover:underline">Delete</button>
                </form>
              )}
            </div>
          ))}
        </div>
        {canManage && (
          <form action="/api/catalogue" method="post" className="mt-4 grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-12 sm:items-end">
            <input type="hidden" name="entity" value="currency" />
            <input type="hidden" name="action" value="upsert" />
            <input type="hidden" name="checkbox_form" value="1" />
            <label className="text-xs sm:col-span-1">Code<input name="code" required maxLength={3} placeholder="EUR" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-3">Name<input name="name" required placeholder="Euro" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Symbol<input name="symbol" required placeholder="€" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Rate to INR<input name="rate_to_inr" type="number" step="0.0001" min="0.0001" required className={`${field} mt-1`} /></label>
            <div className="flex items-center gap-3 sm:col-span-5">
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked /> Active</label>
              <button className={btn}>Add currency</button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Units of measure ({data.units.length})</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.units.map((u) => (
            <div key={u.code} className="flex items-end gap-2 rounded-xl border border-border p-3">
              <form action="/api/catalogue" method="post" className="grid flex-1 gap-2 sm:grid-cols-12 sm:items-end">
                <input type="hidden" name="entity" value="unit" />
                <input type="hidden" name="action" value="upsert" />
                <input type="hidden" name="checkbox_form" value="1" />
                <input type="hidden" name="code" value={u.code} />
                <label className="text-xs sm:col-span-3">Code<input value={u.code} disabled className={`${field} mt-1 bg-muted`} /></label>
                <label className="text-xs sm:col-span-4">Name<input name="name" defaultValue={u.name} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-2">Symbol<input name="symbol" defaultValue={u.symbol ?? ''} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Sort<input name="sort_order" type="number" min="0" defaultValue={u.sort_order} className={`${field} mt-1`} /></label>
                <div className="flex items-center gap-2 sm:col-span-2">
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked={u.is_active} /> On</label>
                  {canManage && <button className={btn}>Save</button>}
                </div>
              </form>
              {canManage && (
                <form action="/api/catalogue" method="post">
                  <input type="hidden" name="entity" value="unit" />
                  <input type="hidden" name="action" value="delete" />
                  <input type="hidden" name="code" value={u.code} />
                  <button className="text-xs text-red-600 hover:underline">Delete</button>
                </form>
              )}
            </div>
          ))}
        </div>
        {canManage && (
          <form action="/api/catalogue" method="post" className="mt-4 grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-12 sm:items-end">
            <input type="hidden" name="entity" value="unit" />
            <input type="hidden" name="action" value="upsert" />
            <input type="hidden" name="checkbox_form" value="1" />
            <label className="text-xs sm:col-span-2">Code<input name="code" required placeholder="dozen" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-3">Name<input name="name" required placeholder="Dozen" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Symbol<input name="symbol" placeholder="dz" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Sort<input name="sort_order" type="number" min="0" defaultValue={10} className={`${field} mt-1`} /></label>
            <div className="flex items-center gap-3 sm:col-span-3">
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked /> Active</label>
              <button className={btn}>Add unit</button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Categories ({data.categories.length})</h2>
        <div className="mt-4 space-y-3">
          {data.categories.map((c) => (
            <div key={c.id} className="rounded-xl border border-border p-3">
              <form action="/api/catalogue" method="post" className="grid gap-2 sm:grid-cols-12 sm:items-end">
                <input type="hidden" name="entity" value="category" />
                <input type="hidden" name="action" value="upsert" />
                <input type="hidden" name="checkbox_form" value="1" />
                <input type="hidden" name="id" value={c.id} />
                <label className="text-xs sm:col-span-2">Name<input name="name" defaultValue={c.name} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-2">Slug<input name="slug" defaultValue={c.slug} required className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-2">Parent
                  <select name="parent_id" defaultValue={c.parent_id ?? ''} className={`${field} mt-1`}>
                    <option value="">None</option>
                    {data.categories.filter((x) => x.id !== c.id).map((x) => (
                      <option key={x.id} value={x.id}>{x.name}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs sm:col-span-3">Description<input name="description" defaultValue={c.description ?? ''} className={`${field} mt-1`} /></label>
                <label className="text-xs sm:col-span-1">Sort<input name="sort_order" type="number" min="0" defaultValue={c.sort_order} className={`${field} mt-1`} /></label>
                <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked={c.is_active} /> Active</label>
                  {canManage && <button className={btn}>Save</button>}
                </div>
              </form>
              {canManage && (
                <form action="/api/catalogue" method="post" className="mt-2">
                  <input type="hidden" name="entity" value="category" />
                  <input type="hidden" name="action" value="delete" />
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-xs text-red-600 hover:underline">Delete {c.name}</button>
                </form>
              )}
            </div>
          ))}
        </div>
        {canManage && (
          <form action="/api/catalogue" method="post" className="mt-4 grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-12 sm:items-end">
            <input type="hidden" name="entity" value="category" />
            <input type="hidden" name="action" value="upsert" />
            <input type="hidden" name="checkbox_form" value="1" />
            <label className="text-xs sm:col-span-2">Name<input name="name" required placeholder="Jewellery" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Slug<input name="slug" placeholder="auto" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-2">Parent
              <select name="parent_id" className={`${field} mt-1`}>
                <option value="">None</option>
                {data.categories.map((x) => (
                  <option key={x.id} value={x.id}>{x.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs sm:col-span-3">Description<input name="description" className={`${field} mt-1`} /></label>
            <label className="text-xs sm:col-span-1">Sort<input name="sort_order" type="number" min="0" defaultValue={10} className={`${field} mt-1`} /></label>
            <div className="flex items-center gap-3 sm:col-span-2">
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="is_active" defaultChecked /> Active</label>
              <button className={btnGhost}>Add</button>
            </div>
          </form>
        )}
      </section>
      <p className="text-xs text-muted-foreground">{destinations.length} export destinations configured.</p>
    </div>
  )
}
