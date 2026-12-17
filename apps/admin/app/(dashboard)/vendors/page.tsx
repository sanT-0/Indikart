import { Badge } from '@indikart/ui'
import { getAdminVendorApplications, getAdminVendors } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Vendors' }

const badgeVariant = (status: string) =>
  status === 'verified' || status === 'completed'
    ? 'success'
    : status === 'rejected'
      ? 'error'
      : 'warning'

const docBadge = (status: string) =>
  status === 'verified' ? 'success' : status === 'rejected' ? 'error' : 'warning'

const btn = 'rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700'
const btnGhost = 'rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted'

export default async function VendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const me = await requireArea('vendors')
  const token = await requireToken()
  const { saved, error } = await searchParams
  const [vendorData, applicationData] = await Promise.all([
    getAdminVendors(token, { limit: 100 }),
    getAdminVendorApplications(token),
  ])
  const vendors = vendorData?.vendors ?? []
  const applications = applicationData?.applications ?? []
  const canManage = me.role === 'admin' || me.role === 'ops'
  const verifiedCount = vendors.filter((vendor) => vendor.kyc_status === 'verified').length

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vendors</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {vendors.length} vendors · {verifiedCount} KYC verified. Review KYC documents and set
          vendor verification below.
        </p>
      </div>

      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Vendor record updated.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error === 'backend' ? 'Backend unavailable. Try again.' : error === 'invalid' ? 'Invalid request.' : error}
        </p>
      ) : null}
      {!vendorData && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load vendors.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Vendor</th>
              <th className="p-4 font-medium">KYC</th>
              <th className="p-4 font-medium">Commission</th>
              <th className="p-4 font-medium">Fulfillment</th>
              <th className="p-4 font-medium">Products</th>
              <th className="p-4 font-medium">Orders</th>
              <th className="p-4 font-medium">Joined</th>
              {canManage && <th className="p-4 font-medium">KYC review</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {vendors.map((vendor) => (
              <tr key={vendor.id}>
                <td className="p-4 font-medium">{vendor.company_name}</td>
                <td className="p-4">
                  <Badge variant={badgeVariant(vendor.kyc_status)}>{vendor.kyc_status}</Badge>
                </td>
                <td className="p-4">{vendor.commission_rate}%</td>
                <td className="p-4">{vendor.fulfillment_type.replace('_', ' ')}</td>
                <td className="p-4">{vendor.products_count}</td>
                <td className="p-4">{vendor.orders_count}</td>
                <td className="p-4 whitespace-nowrap">{date(vendor.created_at)}</td>
                {canManage && (
                  <td className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {vendor.kyc_status !== 'verified' && (
                        <form action="/api/vendors/kyc" method="post">
                          <input type="hidden" name="vendor_id" value={vendor.id} />
                          <input type="hidden" name="status" value="verified" />
                          <button className={btn}>Verify KYC</button>
                        </form>
                      )}
                      {vendor.kyc_status !== 'rejected' && (
                        <form action="/api/vendors/kyc" method="post">
                          <input type="hidden" name="vendor_id" value={vendor.id} />
                          <input type="hidden" name="status" value="rejected" />
                          <button className={btnGhost}>Reject</button>
                        </form>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {vendors.length === 0 && (
              <tr>
                <td colSpan={canManage ? 8 : 7} className="p-6 text-center text-muted-foreground">
                  No vendors yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Vendor applications &amp; KYC documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Private KYC documents are stored inline and streamed only through signed-in operator
            links. Legacy metadata-only rows cannot be downloaded.
          </p>
        </div>
        {!applicationData ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
            Could not load vendor applications.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-white">
            <table className="w-full min-w-[960px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="p-4 font-medium">Applicant</th>
                  <th className="p-4 font-medium">Business</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">KYC documents</th>
                  <th className="p-4 font-medium">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {applications.map((app) => (
                  <tr key={app.id} className="align-top">
                    <td className="p-4">
                      <p className="font-medium">{app.trade_name ?? app.legal_name ?? app.email}</p>
                      <p className="text-xs text-muted-foreground">{app.email}</p>
                      {app.phone ? <p className="text-xs text-muted-foreground">{app.phone}</p> : null}
                    </td>
                    <td className="p-4 text-xs">
                      <p>GSTIN {app.gstin ?? '—'}</p>
                      <p>PAN {app.pan ?? '—'}</p>
                      <p>IEC {app.iec ?? '—'}</p>
                      <p>Bank {app.bank_ready ? 'ready' : 'not added'}</p>
                    </td>
                    <td className="p-4">
                      <Badge variant={badgeVariant(app.status)}>{app.status}</Badge>
                      {app.rejection_reason ? (
                        <p className="mt-1 text-xs text-red-700">{app.rejection_reason}</p>
                      ) : null}
                    </td>
                    <td className="p-4">
                      {app.documents.length === 0 ? (
                        <span className="text-xs text-muted-foreground">No documents</span>
                      ) : (
                        <ul className="space-y-2">
                          {app.documents.map((doc) => (
                            <li key={doc.id} className="rounded-lg border border-border p-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium">{doc.document_type.replace(/_/g, ' ')}</span>
                                <Badge variant={docBadge(doc.status)}>{doc.status}</Badge>
                                <span className="text-muted-foreground">{doc.file_name}</span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                {doc.has_content ? (
                                  <>
                                    <a
                                      className="text-brand-600 hover:underline"
                                      href={`/api/vendor-applications/${app.id}/documents/${doc.id}`}
                                    >
                                      Download (private)
                                    </a>
                                    {canManage && doc.status !== 'verified' && (
                                      <form action={`/api/vendor-applications/${app.id}/documents/${doc.id}`} method="post">
                                        <input type="hidden" name="status" value="verified" />
                                        <button className="text-emerald-700 hover:underline">Verify</button>
                                      </form>
                                    )}
                                    {canManage && doc.status !== 'rejected' && (
                                      <form action={`/api/vendor-applications/${app.id}/documents/${doc.id}`} method="post">
                                        <input type="hidden" name="status" value="rejected" />
                                        <button className="text-red-600 hover:underline">Reject</button>
                                      </form>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-muted-foreground">Legacy metadata only</span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="p-4 whitespace-nowrap text-xs text-muted-foreground">{date(app.created_at)}</td>
                  </tr>
                ))}
                {applications.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      No vendor applications yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
