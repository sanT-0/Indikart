import Link from 'next/link'
import { Badge, Button, Input } from '@indikart/ui'
import { getAdminExportOps, type AdminExportOperation } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, dateTime, money } from '@/lib/format'

export const metadata = { title: 'Export operations' }

const CHECKLIST = [
  ['commercial_invoice', 'Commercial invoice'],
  ['packing_list', 'Packing list'],
  ['certificate_of_origin', 'Certificate of origin'],
  ['kyc_verified', 'KYC / compliance verified'],
] as const

const NEXT_STAGE: Record<
  AdminExportOperation['status'],
  { value: AdminExportOperation['status']; label: string } | undefined
> = {
  awaiting: { value: 'docs_approved', label: 'Approve documents' },
  docs_approved: { value: 'dispatched', label: 'Mark dispatched' },
  dispatched: { value: 'delivered', label: 'Mark delivered' },
  delivered: undefined,
}

const STAGE_VARIANT: Record<AdminExportOperation['status'], 'outline' | 'warning' | 'secondary' | 'success'> = {
  awaiting: 'outline',
  docs_approved: 'warning',
  dispatched: 'secondary',
  delivered: 'success',
}

const CUSTOMS_VARIANT: Record<AdminExportOperation['customs_status'], 'outline' | 'success' | 'error'> = {
  pending: 'outline',
  cleared: 'success',
  held: 'error',
}

const field = 'mt-1 w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const fieldSm = 'mt-1 h-8 w-full rounded-lg border border-border bg-white px-2 text-xs'
const label = 'text-xs font-medium uppercase tracking-wide text-muted-foreground'

function statusLabel(value: string): string {
  return value.replace(/_/g, ' ')
}

function Message({ msg, error }: { msg?: string; error?: string }) {
  return (
    <>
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
    </>
  )
}

export default async function ExportOpsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; msg?: string; error?: string }>
}) {
  await requireArea('export-ops')
  const token = await requireToken()
  const { status, msg, error } = await searchParams
  const activeStatus = status && status !== 'all' ? status : undefined
  const data = await getAdminExportOps(token, activeStatus)

  if (!data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Export operations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Export checklist, customs status, shipping instructions and shipment exceptions.
          </p>
        </div>
        <Message msg={msg} error={error ?? 'Could not load export operations. Please refresh.'} />
      </div>
    )
  }

  const filters = [
    { key: 'all', label: 'All', count: data.counts.total },
    { key: 'awaiting', label: 'Awaiting', count: data.counts.awaiting },
    { key: 'docs_approved', label: 'Docs approved', count: data.counts.docs_approved },
    { key: 'dispatched', label: 'Dispatched', count: data.counts.dispatched },
    { key: 'delivered', label: 'Delivered', count: data.counts.delivered },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Export operations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.counts.total} orders in the export queue · {data.counts.open_exceptions} open exceptions.
          Approve documents, track customs, dispatch and resolve exceptions before delivery.
        </p>
      </div>

      <Message msg={msg} error={error} />

      <nav className="flex flex-wrap gap-2" aria-label="Filter export operations by stage">
        {filters.map((filter) => {
          const active = (activeStatus ?? 'all') === filter.key
          return (
            <Link
              key={filter.key}
              href={filter.key === 'all' ? '/export-ops' : `/export-ops?status=${filter.key}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                active
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-border bg-white text-muted-foreground hover:text-foreground'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              {filter.label} ({filter.count})
            </Link>
          )
        })}
      </nav>

      {data.orders.length === 0 ? (
        <p className="rounded-2xl border border-border bg-white p-6 text-sm text-muted-foreground">
          No orders in this export stage.
        </p>
      ) : (
        <div className="space-y-5">
          {data.orders.map((order) => {
            const op = order.operation
            const openExceptions = order.exceptions.filter((item) => item.status === 'open')
            const allChecked = CHECKLIST.every(([key]) => op.checklist[key])
            const next = NEXT_STAGE[op.status]
            const canAdvance =
              Boolean(next) &&
              (next?.value === 'docs_approved' ? allChecked : true) &&
              (next?.value === 'dispatched' || next?.value === 'delivered'
                ? openExceptions.length === 0
                : true)

            return (
              <article
                key={order.order_id}
                id={`order-${order.order_id}`}
                className="space-y-4 rounded-2xl border border-border bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/orders/${order.order_id}`}
                        className="text-lg font-semibold text-brand-700 underline"
                      >
                        Order #{order.display_id}
                      </Link>
                      <Badge variant={STAGE_VARIANT[op.status]}>{statusLabel(op.status)}</Badge>
                      <Badge variant={CUSTOMS_VARIANT[op.customs_status]}>
                        customs {op.customs_status}
                      </Badge>
                      {openExceptions.length > 0 && (
                        <Badge variant="error">{openExceptions.length} open exception{openExceptions.length === 1 ? '' : 's'}</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {order.email} · placed {date(order.created_at)} · {order.business_model.replace(/_/g, ' ')} ·{' '}
                      {order.destination_city ? `${order.destination_city}, ` : ''}
                      {order.destination_country ?? '—'} · {money(order.total, order.currency_code)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <a
                      href={`/api/orders/documents?id=${order.order_id}&kind=commercial`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 underline"
                    >
                      Commercial invoice
                    </a>
                    <a
                      href={`/api/orders/documents?id=${order.order_id}&kind=packing`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 underline"
                    >
                      Packing list
                    </a>
                    <a
                      href={`/api/orders/documents?id=${order.order_id}&kind=auto`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 underline"
                    >
                      Invoice (auto)
                    </a>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="rounded-xl border border-border p-4">
                    <h2 className="text-sm font-semibold">Document checklist</h2>
                    <form action="/api/export-ops" method="post" className="mt-3 space-y-3">
                      <input type="hidden" name="order_id" value={order.order_id} />
                      <input type="hidden" name="action" value="checklist" />
                      <fieldset className="grid gap-2 sm:grid-cols-2">
                        <legend className="sr-only">Documents required before approving</legend>
                        {CHECKLIST.map(([key, labelText]) => (
                          <label key={key} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              name={key}
                              defaultChecked={op.checklist[key]}
                              aria-label={`${labelText} for order #${order.display_id}`}
                            />
                            {labelText}
                          </label>
                        ))}
                      </fieldset>
                      <Button type="submit" size="sm" variant="outline">
                        Save checklist
                      </Button>
                    </form>
                  </section>

                  <section className="rounded-xl border border-border p-4">
                    <h2 className="text-sm font-semibold">Stage, customs &amp; shipping instructions</h2>
                    {next ? (
                      <form action="/api/export-ops" method="post" className="mt-3 space-y-1">
                        <input type="hidden" name="order_id" value={order.order_id} />
                        <input type="hidden" name="action" value="status" />
                        <input type="hidden" name="status" value={next.value} />
                        <Button type="submit" size="sm" disabled={!canAdvance}>
                          {next.label}
                        </Button>
                        {!canAdvance && (
                          <p className="text-xs text-muted-foreground">
                            {next.value === 'docs_approved'
                              ? 'Tick and save every checklist item to approve documents.'
                              : 'Resolve all open exceptions before advancing.'}
                          </p>
                        )}
                      </form>
                    ) : (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Delivered{op.delivered_at ? ` ${dateTime(op.delivered_at)}` : ''}. No further stage action.
                      </p>
                    )}

                    <form action="/api/export-ops" method="post" className="mt-4 space-y-2 border-t border-border pt-3">
                      <input type="hidden" name="order_id" value={order.order_id} />
                      <input type="hidden" name="action" value="details" />
                      <label className="block">
                        <span className={label}>Customs status</span>
                        <select
                          name="customs_status"
                          defaultValue={op.customs_status}
                          className={field}
                          aria-label={`Customs status for order #${order.display_id}`}
                        >
                          <option value="pending">pending</option>
                          <option value="cleared">cleared</option>
                          <option value="held">held</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className={label}>Shipping instructions</span>
                        <textarea
                          name="shipping_instructions"
                          rows={2}
                          maxLength={1000}
                          defaultValue={op.shipping_instructions ?? ''}
                          placeholder="Courier handover, label notes, documents pouch…"
                          className={field}
                          aria-label={`Shipping instructions for order #${order.display_id}`}
                        />
                      </label>
                      <div className="flex items-center justify-between gap-2">
                        <Button type="submit" size="sm" variant="outline">
                          Save export details
                        </Button>
                        <span className="text-[11px] text-muted-foreground">
                          {op.updated_by ? `Updated by ${op.updated_by}` : 'Not actioned yet'}
                          {op.approved_by ? ` · approved by ${op.approved_by}` : ''}
                        </span>
                      </div>
                    </form>
                  </section>
                </div>

                <section className="rounded-xl border border-border p-4">
                  <h2 className="text-sm font-semibold">Shipment exceptions</h2>
                  {order.exceptions.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">No exceptions logged.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {order.exceptions.map((exception) => (
                        <li key={exception.id} className="rounded-lg border border-border p-3 text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={exception.status === 'open' ? 'error' : 'success'}>
                              {exception.status}
                            </Badge>
                            <span className="font-medium capitalize">
                              {statusLabel(exception.kind)}
                            </span>
                            {exception.shipment_id && (
                              <span className="font-mono text-[11px] text-muted-foreground">
                                shipment {exception.shipment_id}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                              logged {dateTime(exception.created_at)}
                              {exception.reported_by ? ` by ${exception.reported_by}` : ''}
                            </span>
                          </div>
                          <p className="mt-1 text-sm">{exception.note}</p>
                          {exception.resolution && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Resolution: {exception.resolution}
                              {exception.resolved_by ? ` · ${exception.resolved_by}` : ''}
                              {exception.resolved_at ? ` · ${dateTime(exception.resolved_at)}` : ''}
                            </p>
                          )}
                          {exception.status === 'open' && (
                            <form action="/api/export-ops" method="post" className="mt-2 flex flex-wrap items-end gap-2">
                              <input type="hidden" name="order_id" value={order.order_id} />
                              <input type="hidden" name="action" value="exception-resolve" />
                              <input type="hidden" name="exception_id" value={exception.id} />
                              <label className="min-w-[220px] flex-1 text-xs">
                                Resolution
                                <Input
                                  name="resolution"
                                  required
                                  maxLength={500}
                                  placeholder="How was this resolved?"
                                  className={fieldSm}
                                  aria-label={`Resolution for ${exception.kind} exception on order #${order.display_id}`}
                                />
                              </label>
                              <Button type="submit" size="sm">
                                Resolve
                              </Button>
                            </form>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    action="/api/export-ops"
                    method="post"
                    className="mt-4 grid gap-2 border-t border-border pt-3 sm:grid-cols-[180px_180px_1fr_auto] sm:items-end"
                  >
                    <input type="hidden" name="order_id" value={order.order_id} />
                    <input type="hidden" name="action" value="exception-open" />
                    <label className="text-xs">
                      Exception type
                      <select
                        name="kind"
                        defaultValue="delayed"
                        className={fieldSm}
                        aria-label={`Exception type for order #${order.display_id}`}
                      >
                        <option value="delayed">Delayed</option>
                        <option value="damaged">Damaged</option>
                        <option value="lost">Lost</option>
                        <option value="customs_hold">Customs hold</option>
                      </select>
                    </label>
                    <label className="text-xs">
                      Shipment (optional)
                      <select
                        name="shipment_id"
                        defaultValue=""
                        className={fieldSm}
                        aria-label={`Shipment for new exception on order #${order.display_id}`}
                      >
                        <option value="">Order-level / unassigned</option>
                        {order.shipments.map((shipment) => (
                          <option key={shipment.id} value={shipment.id}>
                            {shipment.carrier} · {shipment.tracking_number}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs">
                      Exception note
                      <Input
                        name="note"
                        required
                        maxLength={500}
                        placeholder="What happened?"
                        className={fieldSm}
                        aria-label={`Exception note for order #${order.display_id}`}
                      />
                    </label>
                    <Button type="submit" size="sm" variant="outline">
                      Log exception
                    </Button>
                  </form>
                </section>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
