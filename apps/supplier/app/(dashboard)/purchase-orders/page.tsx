import { cookies } from 'next/headers'
import { Badge, Button, Input } from '@indikart/ui'
import { getSupplierPurchaseOrders } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Purchase orders' }

const label = 'text-xs font-medium uppercase tracking-wide text-muted-foreground'

export default async function PurchaseOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>
}) {
  const { msg, error } = await searchParams
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const data = token ? await getSupplierPurchaseOrders(token) : null
  const orders = data?.purchase_orders ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Purchase orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {orders.length} purchase orders from Indikartz. Confirm or reject new orders, mark ready,
          dispatch, and share invoices or QC documents.
        </p>
      </div>

      {msg && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          {msg}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load purchase orders. Please refresh.
        </p>
      )}

      {orders.length === 0 && data ? (
        <section className="rounded-2xl border border-border bg-white p-5">
          <p className="text-sm text-muted-foreground">No purchase orders yet.</p>
        </section>
      ) : (
        <ul className="space-y-4">
          {orders.map((po) => (
            <li key={po.id} className="rounded-2xl border border-border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{po.number}</p>
                  <p className="text-xs text-muted-foreground">
                    Received {date(po.created_at)}
                    {po.expected_delivery_date ? ` · expected delivery ${date(po.expected_delivery_date)}` : ''}
                    {po.payment_terms ? ` · ${po.payment_terms}` : ''}
                  </p>
                  {po.notes && <p className="mt-1 text-sm text-muted-foreground">{po.notes}</p>}
                </div>
                <Badge
                  variant={
                    po.status === 'received'
                      ? 'success'
                      : po.status === 'cancelled' || po.status === 'rejected'
                        ? 'error'
                        : 'warning'
                  }
                >
                  {po.status}
                </Badge>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="p-2 font-medium">Description</th>
                      <th className="p-2 font-medium">Qty</th>
                      <th className="p-2 text-right font-medium">Unit cost</th>
                      <th className="p-2 text-right font-medium">Line total</th>
                      <th className="p-2 text-right font-medium">Received</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {po.items.map((item) => (
                      <tr key={item.id}>
                        <td className="p-2">{item.description}</td>
                        <td className="p-2">
                          {item.quantity} {item.unit_code}
                        </td>
                        <td className="p-2 text-right">{money(item.unit_cost, po.currency_code)}</td>
                        <td className="p-2 text-right">{money(item.line_total, po.currency_code)}</td>
                        <td className="p-2 text-right">{item.received_qty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="mt-2 text-xs text-muted-foreground">
                Subtotal {money(po.subtotal, po.currency_code)} · shipping{' '}
                {money(po.shipping_cost, po.currency_code)} · tax {money(po.tax_total, po.currency_code)} ·{' '}
                <span className="font-semibold text-foreground">
                  total {money(po.total, po.currency_code)}
                </span>
              </p>

              {(po.documents.length > 0 || po.receipts.length > 0) && (
                <div className="mt-2 space-y-1 text-xs">
                  {po.documents.map((doc) => (
                    <p key={doc.id}>
                      📎{' '}
                      <a
                        href={`/api/purchase-orders/document?po=${po.id}&doc=${doc.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-600 underline"
                      >
                        {doc.original_name}
                      </a>{' '}
                      <span className="text-muted-foreground">({doc.kind})</span>
                    </p>
                  ))}
                  {po.receipts.map((r) => (
                    <p key={r.id} className="text-muted-foreground">
                      Goods receipt {date(r.received_at)} · QC {r.quality_status}
                      {r.notes ? ` · ${r.notes}` : ''}
                    </p>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {po.status === 'sent' && (
                  <>
                    <StatusForm poId={po.id} status="confirmed" label="Confirm PO" />
                    <details>
                      <summary className="cursor-pointer rounded-md border border-border px-3 py-2 text-sm">
                        Reject
                      </summary>
                      <form action="/api/purchase-orders/action" method="post" className="mt-2 flex gap-2">
                        <input type="hidden" name="action" value="status" />
                        <input type="hidden" name="po_id" value={po.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <Input name="note" placeholder="Reason for rejecting" required aria-label="Rejection reason" />
                        <Button type="submit" size="sm" variant="outline">
                          Submit
                        </Button>
                      </form>
                    </details>
                  </>
                )}
                {po.status === 'confirmed' && (
                  <>
                    <StatusForm poId={po.id} status="ready" label="Mark ready" />
                    <StatusForm poId={po.id} status="dispatched" label="Mark dispatched" />
                  </>
                )}
                {po.status === 'ready' && <StatusForm poId={po.id} status="dispatched" label="Mark dispatched" />}
              </div>

              <details className="mt-3 rounded-lg border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium">Upload document</summary>
                <form
                  action="/api/purchase-orders/action"
                  method="post"
                  encType="multipart/form-data"
                  className="mt-3 flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="action" value="document" />
                  <input type="hidden" name="po_id" value={po.id} />
                  <label className="block">
                    <span className={label}>Kind</span>
                    <select
                      name="kind"
                      defaultValue="invoice"
                      className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
                    >
                      <option value="invoice">invoice</option>
                      <option value="packing_list">packing_list</option>
                      <option value="qc_report">qc_report</option>
                      <option value="other">other</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className={label}>File (PDF/image, max 5 MB)</span>
                    <input type="file" name="file" required className="mt-1 block text-sm" aria-label="PO document file" />
                  </label>
                  <Button type="submit" size="sm" variant="outline">
                    Upload
                  </Button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StatusForm({ poId, status, label: text }: { poId: string; status: string; label: string }) {
  return (
    <form action="/api/purchase-orders/action" method="post">
      <input type="hidden" name="action" value="status" />
      <input type="hidden" name="po_id" value={poId} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" size="sm">
        {text}
      </Button>
    </form>
  )
}
