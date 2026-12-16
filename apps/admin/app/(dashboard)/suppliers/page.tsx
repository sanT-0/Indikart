import { Badge } from '@indikart/ui'
import { getAdminSuppliers } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Suppliers' }

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('suppliers')
  const { saved, error } = await searchParams
  const token = await requireToken()
  const data = await getAdminSuppliers(token)
  const suppliers = data?.suppliers ?? []
  const canManage = me.role === 'admin' || me.role === 'ops'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Suppliers</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Suppliers used for merchant-exporter purchase orders. Suppliers sign in at the supplier
          portal to confirm POs and share dispatch updates.
        </p>
      </div>

      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Supplier created. Share the login with their team.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {decodeURIComponent(error)}
        </p>
      ) : null}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load suppliers.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Supplier</th>
              <th className="p-4 font-medium">Contact</th>
              <th className="p-4 font-medium">GSTIN / PAN</th>
              <th className="p-4 font-medium">Location</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Added</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {suppliers.map((supplier) => (
              <tr key={supplier.id}>
                <td className="p-4">
                  <p className="font-medium">{supplier.company_name}</p>
                  <p className="text-xs text-muted-foreground">{supplier.login_email ?? supplier.email}</p>
                </td>
                <td className="p-4">
                  <p>{supplier.contact_name ?? '—'}</p>
                  <p className="text-xs text-muted-foreground">{supplier.phone ?? '—'}</p>
                </td>
                <td className="p-4 text-xs text-muted-foreground">
                  {[supplier.gstin, supplier.pan].filter(Boolean).join(' · ') || '—'}
                </td>
                <td className="p-4 text-xs text-muted-foreground">
                  {[supplier.city, supplier.state, supplier.country_code].filter(Boolean).join(', ')}
                </td>
                <td className="p-4">
                  <Badge variant={supplier.status === 'active' ? 'success' : 'warning'}>
                    {supplier.status}
                  </Badge>
                </td>
                <td className="p-4 whitespace-nowrap text-muted-foreground">{date(supplier.created_at)}</td>
              </tr>
            ))}
            {suppliers.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted-foreground">
                  No suppliers yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {canManage && (
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="font-semibold">Add supplier</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Creates the supplier record and a login for the supplier portal.
          </p>
          <form action="/api/suppliers" method="post" className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="company_name" className="text-sm font-medium">Company name</label>
              <input id="company_name" name="company_name" required className={field} />
            </div>
            <div>
              <label htmlFor="contact_name" className="text-sm font-medium">Contact name</label>
              <input id="contact_name" name="contact_name" className={field} />
            </div>
            <div>
              <label htmlFor="email" className="text-sm font-medium">Login email</label>
              <input id="email" name="email" type="email" required className={field} />
            </div>
            <div>
              <label htmlFor="password" className="text-sm font-medium">Temporary password</label>
              <input id="password" name="password" type="password" minLength={8} required className={field} />
            </div>
            <div>
              <label htmlFor="phone" className="text-sm font-medium">Phone</label>
              <input id="phone" name="phone" className={field} />
            </div>
            <div>
              <label htmlFor="gstin" className="text-sm font-medium">GSTIN</label>
              <input id="gstin" name="gstin" className={field} />
            </div>
            <div>
              <label htmlFor="pan" className="text-sm font-medium">PAN</label>
              <input id="pan" name="pan" className={field} />
            </div>
            <div>
              <label htmlFor="country_code" className="text-sm font-medium">Country code</label>
              <input id="country_code" name="country_code" defaultValue="IN" maxLength={2} className={field} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address" className="text-sm font-medium">Address</label>
              <input id="address" name="address" className={field} />
            </div>
            <div>
              <label htmlFor="city" className="text-sm font-medium">City</label>
              <input id="city" name="city" className={field} />
            </div>
            <div>
              <label htmlFor="state" className="text-sm font-medium">State</label>
              <input id="state" name="state" className={field} />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Create supplier
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  )
}
