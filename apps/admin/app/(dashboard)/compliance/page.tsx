import { Badge } from '@indikart/ui'
import { getAdminCompliance } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Compliance' }

const field = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const btn = 'rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700'
const btnGhost = 'rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted'
const badgeVariant = (status: string) =>
  status === 'verified' ? 'success' : status === 'rejected' ? 'error' : 'warning'

const dateInput = (value: string | null) => {
  if (!value) return ''
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10)
}

const kb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`

function Msg({ error, saved }: { error?: string; saved?: string }) {
  return (
    <>
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Compliance saved.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error === 'backend' ? 'Backend unavailable. Try again.' : error}
        </p>
      ) : null}
    </>
  )
}

export default async function CompliancePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('compliance')
  const token = await requireToken()
  const { saved, error } = await searchParams
  const data = await getAdminCompliance(token)
  const canManage = me.role === 'admin' || me.role === 'ops'

  if (!data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Compliance</h1>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load compliance records.
        </p>
      </div>
    )
  }

  const pendingProducts = data.products.filter(
    (p) => p.export_compliance && (!p.export_compliance.verified_at || p.pending_countries > 0)
  ).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Compliance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.products.length} products · {pendingProducts} awaiting verification. Destination rows
          only become buyable after an operator verifies them.
        </p>
      </div>

      <Msg error={error} saved={saved} />

      <div className="space-y-4">
        {data.products.map((product) => {
          const exp = product.export_compliance
          const offeredCodes = new Set(product.availability.map((row) => row.country_code))
          const unlistedCountries = data.countries.filter((c) => !offeredCodes.has(c.code))
          const isVerified = Boolean(exp?.verified_at) && product.pending_countries === 0
          return (
            <section key={product.id} className="rounded-2xl border border-border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{product.title}</h2>
                  <p className="text-xs text-muted-foreground">
                    {product.vendor?.company_name ?? 'No vendor'} · {product.handle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={product.status === 'published' ? 'success' : 'warning'}>
                    {product.status}
                  </Badge>
                  <Badge variant={isVerified ? 'success' : 'warning'}>
                    {isVerified
                      ? `verified${exp?.verified_at ? ` ${date(exp.verified_at)}` : ''}`
                      : 'needs review'}
                  </Badge>
                  {product.pending_countries > 0 ? (
                    <Badge variant="warning">{product.pending_countries} pending countries</Badge>
                  ) : null}
                </div>
              </div>

              {exp ? (
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-border p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">Export compliance</p>
                      {canManage && (
                        <form action="/api/compliance" method="post">
                          <input type="hidden" name="action" value="verify_product" />
                          <input type="hidden" name="product_id" value={product.id} />
                          <button className={btn}>Verify all destinations</button>
                        </form>
                      )}
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <dt className="text-muted-foreground">Exportable</dt>
                      <dd>{exp.is_exportable ? 'Yes' : 'No'}</dd>
                      <dt className="text-muted-foreground">HS code</dt>
                      <dd>{exp.hs_code ?? '—'}</dd>
                      <dt className="text-muted-foreground">Origin</dt>
                      <dd>{exp.origin_country ?? '—'}</dd>
                      <dt className="text-muted-foreground">License required</dt>
                      <dd>{exp.requires_license ? 'Yes' : 'No'}</dd>
                      <dt className="text-muted-foreground">License</dt>
                      <dd>{[exp.license_type, exp.license_number].filter(Boolean).join(' · ') || '—'}</dd>
                      <dt className="text-muted-foreground">License expiry</dt>
                      <dd>{exp.license_expiry ? date(exp.license_expiry) : '—'}</dd>
                      <dt className="text-muted-foreground">Restricted countries</dt>
                      <dd>{exp.restricted_countries?.join(', ') || '—'}</dd>
                      <dt className="text-muted-foreground">Verified</dt>
                      <dd>
                        {exp.verified_by
                          ? `${exp.verified_by}${exp.verified_at ? ` · ${date(exp.verified_at)}` : ''}`
                          : 'Not yet'}
                      </dd>
                    </dl>
                    {canManage && (
                      <details className="mt-3 text-xs">
                        <summary className="cursor-pointer text-brand-600">Edit compliance record</summary>
                        <form action="/api/compliance" method="post" className="mt-2 grid gap-2 sm:grid-cols-2">
                          <input type="hidden" name="action" value="update_compliance" />
                          <input type="hidden" name="product_id" value={product.id} />
                          <label className="text-xs">
                            HS code
                            <input name="hs_code" defaultValue={exp.hs_code ?? ''} pattern="\d{6,8}" className={`${field} mt-1`} />
                          </label>
                          <label className="text-xs">
                            License expiry
                            <input name="license_expiry" type="date" defaultValue={dateInput(exp.license_expiry)} className={`${field} mt-1`} />
                          </label>
                          <label className="text-xs">
                            License type
                            <input name="license_type" defaultValue={exp.license_type ?? ''} className={`${field} mt-1`} />
                          </label>
                          <label className="text-xs">
                            License number
                            <input name="license_number" defaultValue={exp.license_number ?? ''} className={`${field} mt-1`} />
                          </label>
                          <label className="text-xs">
                            Restricted countries (comma separated)
                            <input name="restricted_countries" defaultValue={exp.restricted_countries?.join(', ') ?? ''} placeholder="PK, IR" className={`${field} mt-1`} />
                          </label>
                          <div className="flex items-end gap-4">
                            <label className="text-xs">
                              Exportable
                              <select name="is_exportable" defaultValue={String(exp.is_exportable)} className={`${field} mt-1`}>
                                <option value="true">Yes</option>
                                <option value="false">No</option>
                              </select>
                            </label>
                            <label className="text-xs">
                              License required
                              <select name="requires_license" defaultValue={String(exp.requires_license)} className={`${field} mt-1`}>
                                <option value="false">No</option>
                                <option value="true">Yes</option>
                              </select>
                            </label>
                            <button className={btn}>Save</button>
                          </div>
                        </form>
                      </details>
                    )}
                  </div>

                  <div className="rounded-xl border border-border p-3">
                    <p className="text-sm font-medium">Product documents</p>
                    {product.documents.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">No compliance documents uploaded.</p>
                    ) : (
                      <ul className="mt-2 space-y-2 text-xs">
                        {product.documents.map((doc) => (
                          <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2">
                            <span>
                              <span className="font-medium">{doc.file_name}</span>
                              <span className="text-muted-foreground"> · {doc.kind} · {kb(doc.size_bytes)}</span>
                            </span>
                            {doc.has_content ? (
                              <a className="text-brand-600 hover:underline" href={`/api/compliance/documents/${doc.id}`}>
                                Download (private)
                              </a>
                            ) : (
                              <span className="text-muted-foreground">Legacy metadata only</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">No export compliance record.</p>
              )}

              <div className="mt-4 overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[760px] text-xs">
                  <thead className="border-b border-border bg-muted/40 text-left uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="p-2 font-medium">Destination</th>
                      <th className="p-2 font-medium">Offered</th>
                      <th className="p-2 font-medium">Verification</th>
                      <th className="p-2 font-medium">Lead days</th>
                      <th className="p-2 font-medium">Reason</th>
                      <th className="p-2 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {product.availability.map((row) => (
                      <tr key={row.id}>
                        <td className="p-2 font-medium">{row.country_name} ({row.country_code})</td>
                        <td className="p-2">{row.is_available ? 'Allowed' : 'Blocked'}</td>
                        <td className="p-2">
                          <Badge variant={badgeVariant(row.verification_status)}>{row.verification_status}</Badge>
                          {row.verified_by ? <span className="ml-1 text-muted-foreground">by {row.verified_by}</span> : null}
                        </td>
                        <td className="p-2">{row.lead_days ?? '—'}</td>
                        <td className="p-2">{row.restriction_reason ?? '—'}</td>
                        <td className="p-2">
                          {canManage && (
                            <form action="/api/compliance" method="post" className="flex flex-wrap items-center gap-1">
                              <input type="hidden" name="action" value="set_country" />
                              <input type="hidden" name="product_id" value={product.id} />
                              <input type="hidden" name="country_code" value={row.country_code} />
                              <input type="hidden" name="is_available" value={row.is_available ? 'false' : 'true'} />
                              <input type="hidden" name="lead_days" value={row.lead_days ?? ''} />
                              <input type="hidden" name="restriction_reason" value={row.is_available ? 'Blocked by compliance review' : (row.restriction_reason ?? '')} />
                              <button className={btnGhost}>{row.is_available ? 'Block' : 'Allow'}</button>
                            </form>
                          )}
                        </td>
                      </tr>
                    ))}
                    {product.availability.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-3 text-center text-muted-foreground">
                          No destination rows yet. Global availability falls back to shipping rules until a country is set.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {canManage && (
                <form action="/api/compliance" method="post" className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-border p-3">
                  <input type="hidden" name="action" value="set_country" />
                  <input type="hidden" name="product_id" value={product.id} />
                  <label className="text-xs">
                    Destination
                    <select name="country_code" required className={`${field} mt-1`}>
                      <option value="">Select</option>
                      {(unlistedCountries.length ? unlistedCountries : data.countries).map((c) => (
                        <option key={c.code} value={c.code}>{c.name} ({c.code})</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs">
                    Offered
                    <select name="is_available" defaultValue="true" className={`${field} mt-1`}>
                      <option value="true">Allowed</option>
                      <option value="false">Blocked</option>
                    </select>
                  </label>
                  <label className="text-xs">
                    Lead days
                    <input name="lead_days" type="number" min="0" className={`${field} mt-1 w-24`} />
                  </label>
                  <label className="flex-1 text-xs">
                    Reason
                    <input name="restriction_reason" placeholder="Optional" className={`${field} mt-1`} />
                  </label>
                  <button className={btn}>Save destination</button>
                </form>
              )}
            </section>
          )
        })}
        {data.products.length === 0 && (
          <p className="rounded-2xl border border-border bg-white p-6 text-center text-sm text-muted-foreground">
            No products to verify yet.
          </p>
        )}
      </div>
    </div>
  )
}
