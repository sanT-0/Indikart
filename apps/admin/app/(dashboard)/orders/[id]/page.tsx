import Link from 'next/link'
import { Badge, Button, Input } from '@indikart/ui'
import { getAdminOrder } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date, dateTime, money } from '@/lib/format'

export const metadata = { title: 'Order detail' }

const label = 'text-xs font-medium uppercase tracking-wide text-muted-foreground'
const field = 'mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string; error?: string }>
}) {
  await requireArea('orders')
  const { id } = await params
  const { msg, error } = await searchParams
  const token = await requireToken()
  const data = await getAdminOrder(token, id)

  if (!data) {
    return (
      <div className="space-y-4">
        <Link href="/orders" className="text-sm text-brand-600 underline">
          ← All orders
        </Link>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load this order.
        </p>
      </div>
    )
  }

  const {
    order,
    finance,
    status_history: history,
    business_model: model,
    model_history: modelHistory,
    merchant_finance: merchantFinance,
    marketplace_ledger: ledger,
    vendor_acceptances: acceptances,
    supplier_purchase_orders: purchaseOrders,
    expenses,
    refunds,
    suppliers,
    settlement_adjustments: adjustments,
    export_operation: exportOp,
    shipment_exceptions: shipmentExceptions,
  } = data
  const address = order.shipping_address
  const isMerchant = model?.model === 'merchant_exporter'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/orders" className="text-sm text-brand-600 underline">
            ← All orders
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Order #{order.display_id}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.email} · placed {date(order.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={order.status === 'completed' ? 'success' : 'secondary'}>{order.status}</Badge>
          <a
            href={`/api/orders/documents?id=${order.id}&kind=auto`}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-brand-600 underline"
          >
            Invoice
          </a>
          <a
            href={`/api/orders/documents?id=${order.id}&kind=packing`}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-brand-600 underline"
          >
            Packing list
          </a>
        </div>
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

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Delivery</h2>
          {address ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {[address.first_name, address.last_name].filter(Boolean).join(' ')}
              <br />
              {address.address_1}
              <br />
              {[address.city, address.province, address.postal_code].filter(Boolean).join(', ')}
              <br />
              {address.country_code}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No shipping address recorded.</p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Finance snapshot</h2>
          {finance ? (
            <div className="mt-2 space-y-2 text-sm">
              <dl className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                <dt>Charge currency</dt>
                <dd className="font-mono uppercase">{finance.charge_currency}</dd>
                <dt>Display currency</dt>
                <dd className="font-mono uppercase">{finance.display_currency}</dd>
                <dt>FX (1 display = INR)</dt>
                <dd className="font-mono">{finance.exchange_rate}</dd>
                <dt>FX source</dt>
                <dd>{finance.rate_source}</dd>
                <dt>Destination</dt>
                <dd>{finance.destination_country_code ?? '—'}</dd>
              </dl>
              <div className="space-y-1 border-t border-border pt-2">
                <Row label="Products" value={money(finance.breakdown.product_total, finance.charge_currency)} />
                <Row label="Shipping" value={money(finance.breakdown.shipping_total, finance.charge_currency)} />
                <Row label="Handling" value={money(finance.breakdown.handling_total, finance.charge_currency)} />
                <Row label="Duty estimate" value={money(finance.breakdown.duty_estimate, finance.charge_currency)} />
                <Row label="Tax" value={money(finance.breakdown.tax_total, finance.charge_currency)} />
                <div className="flex justify-between border-t border-border pt-1 font-semibold">
                  <span>Total</span>
                  <span>{money(finance.breakdown.grand_total, finance.charge_currency)}</span>
                </div>
                {finance.display_totals?.grand_total != null && (
                  <p className="text-xs text-muted-foreground">
                    Display total ≈ {money(finance.display_totals.grand_total, finance.display_currency)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No finance snapshot recorded.</p>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">Export operations</h2>
            <Badge variant={exportOp.status === 'delivered' ? 'success' : 'secondary'}>
              {exportOp.status.replace(/_/g, ' ')}
            </Badge>
            <Badge
              variant={
                exportOp.customs_status === 'cleared'
                  ? 'success'
                  : exportOp.customs_status === 'held'
                    ? 'error'
                    : 'outline'
              }
            >
              customs {exportOp.customs_status}
            </Badge>
          </div>
          <Link href="/export-ops" className="text-xs text-brand-600 underline">
            Manage in export ops
          </Link>
        </div>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <p className={label}>Document checklist</p>
            <ul className="flex flex-wrap gap-2 text-xs">
              {[
                ['Commercial invoice', exportOp.checklist.commercial_invoice],
                ['Packing list', exportOp.checklist.packing_list],
                ['Certificate of origin', exportOp.checklist.certificate_of_origin],
                ['KYC verified', exportOp.checklist.kyc_verified],
              ].map(([labelText, done]) => (
                <li key={String(labelText)}>
                  <Badge variant={done ? 'success' : 'outline'}>
                    {done ? '✓' : '○'} {labelText}
                  </Badge>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              {exportOp.shipping_instructions
                ? `Shipping instructions: ${exportOp.shipping_instructions}`
                : 'No shipping instructions recorded.'}
              {exportOp.approved_by
                ? ` · Docs approved by ${exportOp.approved_by}${exportOp.approved_at ? ` on ${date(exportOp.approved_at)}` : ''}`
                : ''}
            </p>
          </div>
          <div>
            <p className={label}>Shipment exceptions ({shipmentExceptions.length})</p>
            {shipmentExceptions.length === 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">No exceptions logged.</p>
            ) : (
              <ul className="mt-1 space-y-2 text-xs">
                {shipmentExceptions.map((exception) => (
                  <li key={exception.id} className="rounded-lg border border-border p-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={exception.status === 'open' ? 'error' : 'success'}>
                        {exception.status}
                      </Badge>
                      <span className="font-medium capitalize">
                        {exception.kind.replace(/_/g, ' ')}
                      </span>
                      <span className="text-muted-foreground">{dateTime(exception.created_at)}</span>
                    </div>
                    <p className="mt-1">{exception.note}</p>
                    {exception.resolution && (
                      <p className="mt-1 text-muted-foreground">
                        Resolution: {exception.resolution}
                        {exception.resolved_at ? ` · ${dateTime(exception.resolved_at)}` : ''}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Business model</h2>
            {model && (
              <Badge variant={model.status === 'locked' ? 'secondary' : 'warning'}>
                {model.model} · {model.status}
              </Badge>
            )}
          </div>
          {model ? (
            <div className="mt-3 space-y-3 text-sm">
              <p className="text-xs text-muted-foreground">
                {model.previous_model ? `Changed from ${model.previous_model}. ` : ''}
                {model.change_reason ? `Reason: ${model.change_reason}` : ''}
              </p>
              <form action="/api/orders/action" method="post" className="space-y-2">
                <input type="hidden" name="action" value="model" />
                <input type="hidden" name="order_id" value={order.id} />
                <label className="block">
                  <span className={label}>Set model</span>
                  <select name="model" defaultValue={model.model} className={field} aria-label="Business model">
                    <option value="marketplace">Marketplace (vendor sells, commission)</option>
                    <option value="merchant_exporter">Merchant-exporter (Indikartz sells, supplier POs)</option>
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Reason (required when locked)</span>
                  <Input name="reason" placeholder="Why is this order changing model?" className="mt-1" />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm">
                    Update model
                  </Button>
                </div>
              </form>
              {model.status !== 'locked' && (
                <form action="/api/orders/action" method="post">
                  <input type="hidden" name="action" value="lock" />
                  <input type="hidden" name="order_id" value={order.id} />
                  <Button type="submit" size="sm" variant="outline">
                    Lock model
                  </Button>
                </form>
              )}
              {modelHistory.length > 0 && (
                <ul className="space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
                  {modelHistory.map((h) => (
                    <li key={h.id}>
                      {h.from_model ?? '—'} → {h.to_model} · {date(h.changed_at)}
                      {h.changed_email ? ` · ${h.changed_email}` : ''}
                      {h.reason ? ` · ${h.reason}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No business model assigned.</p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">
            {isMerchant ? 'Merchant-exporter margin' : 'Vendor acceptances'}
          </h2>
          {isMerchant ? (
            merchantFinance ? (
              <div className="mt-3 space-y-1 text-sm">
                <Row label="Revenue" value={money(merchantFinance.revenue)} />
                <Row label="Supplier cost" value={money(merchantFinance.supplier_cost)} />
                <Row label="Freight" value={money(merchantFinance.shipping_expense)} />
                <Row label="Handling" value={money(merchantFinance.handling_expense)} />
                <Row label="Other expenses" value={money(merchantFinance.other_expenses)} />
                <Row label="Refunds" value={money(merchantFinance.refunds)} />
                <div className="flex justify-between border-t border-border pt-1 font-semibold">
                  <span>Gross margin</span>
                  <span>
                    {money(merchantFinance.gross_margin)} ({merchantFinance.margin_pct}%)
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Margin appears once expenses or a supplier PO are recorded.
              </p>
            )
          ) : acceptances.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {acceptances.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2">
                  <span>{a.vendor_name ?? 'Vendor'}</span>
                  <span className="text-right">
                    <Badge
                      variant={
                        a.status === 'accepted'
                          ? 'success'
                          : a.status === 'rejected'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {a.status}
                    </Badge>
                    {a.rejected_reason && (
                      <span className="block text-xs text-muted-foreground">{a.rejected_reason}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No vendor acceptance requests yet.</p>
          )}
        </section>
      </div>

      <section className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Item</th>
              <th className="p-4 font-medium">Qty</th>
              <th className="p-4 font-medium">Unit price</th>
              <th className="p-4 font-medium">Price snapshot</th>
              <th className="p-4 font-medium">HS / origin</th>
              <th className="p-4 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {order.items.map((item) => {
              const snap = item.line_extension?.price_snapshot
              return (
                <tr key={item.id} className="align-top">
                  <td className="p-4">
                    <p className="font-medium">{item.title}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{item.product_id}</p>
                  </td>
                  <td className="p-4">{item.quantity}</td>
                  <td className="p-4">{money(item.unit_price, order.currency_code)}</td>
                  <td className="p-4 text-xs">
                    {snap ? (
                      <>
                        <span className="font-semibold uppercase">{snap.price_source}</span>
                        <br />
                        Retail {money(Number(snap.retail_price ?? 0), order.currency_code)}
                        {snap.price_rule_id ? (
                          <>
                            <br />
                            Rule <span className="font-mono">{snap.price_rule_id}</span>
                          </>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-4 text-xs">
                    {item.line_extension ? (
                      <>
                        <span className="font-mono">{item.line_extension.hs_code ?? '—'}</span>
                        <br />
                        {item.line_extension.country_of_origin ?? '—'} · {item.line_extension.unit_code}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right font-semibold">
                    {money(item.total, order.currency_code)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      {(ledger.length > 0 || adjustments.length > 0) && (
        <section className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Marketplace commission ledger</h2>
          {ledger.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="p-2 font-medium">Vendor</th>
                    <th className="p-2 text-right font-medium">Sale</th>
                    <th className="p-2 text-right font-medium">Commission</th>
                    <th className="p-2 text-right font-medium">TDS</th>
                    <th className="p-2 text-right font-medium">Net</th>
                    <th className="p-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ledger.map((row) => (
                    <tr key={row.id}>
                      <td className="p-2">{row.vendor_name ?? '—'}</td>
                      <td className="p-2 text-right">{money(row.sale_amount, row.currency_code)}</td>
                      <td className="p-2 text-right">{money(row.commission_amount, row.currency_code)}</td>
                      <td className="p-2 text-right">{money(row.tds_amount, row.currency_code)}</td>
                      <td className="p-2 text-right font-semibold">{money(row.net_amount, row.currency_code)}</td>
                      <td className="p-2">
                        <Badge variant={row.status === 'reversed' ? 'error' : row.payout_id ? 'success' : 'warning'}>
                          {row.status}
                          {row.payout_id ? ` · ${row.payout_status ?? 'payout'}` : ''}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {adjustments.length > 0 && (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {adjustments.map((a) => (
                <li key={a.id}>
                  Clawback {money(a.amount)} · {a.vendor_name ?? a.vendor_id} · {a.reason} · {date(a.created_at)}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="space-y-4 rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Supplier purchase orders</h2>
        {purchaseOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {isMerchant
              ? 'No purchase orders yet. Create one from a supplier to record sourcing cost.'
              : 'Supplier purchase orders are used on merchant-exporter orders.'}
          </p>
        ) : (
          <ul className="space-y-4">
            {purchaseOrders.map((po) => (
              <li key={po.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {po.number}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        · {po.supplier_name ?? po.supplier_id}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Created {date(po.created_at)}
                      {po.expected_delivery_date ? ` · expected ${date(po.expected_delivery_date)}` : ''}
                      {po.payment_terms ? ` · ${po.payment_terms}` : ''}
                    </p>
                  </div>
                  <Badge variant={po.status === 'received' ? 'success' : po.status === 'cancelled' || po.status === 'rejected' ? 'error' : 'warning'}>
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
                          <td className="p-2 text-right">{money(item.unit_cost)}</td>
                          <td className="p-2 text-right">{money(item.line_total)}</td>
                          <td className="p-2 text-right">{item.received_qty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                  Subtotal {money(po.subtotal)} · shipping {money(po.shipping_cost)} · tax {money(po.tax_total)} ·{' '}
                  <span className="font-semibold text-foreground">total {money(po.total)}</span>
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
                        Receipt {date(r.received_at)} · QC {r.quality_status}
                        {r.notes ? ` · ${r.notes}` : ''}
                      </p>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {po.status === 'draft' && <PoStatusForm orderId={order.id} poId={po.id} status="sent" label="Send to supplier" />}
                  {(po.status === 'sent' || po.status === 'draft') && (
                    <>
                      <PoStatusForm orderId={order.id} poId={po.id} status="confirmed" label="Mark confirmed" />
                      <PoStatusForm orderId={order.id} poId={po.id} status="rejected" label="Reject" />
                    </>
                  )}
                  {po.status === 'confirmed' && (
                    <>
                      <PoStatusForm orderId={order.id} poId={po.id} status="ready" label="Mark ready" />
                      <PoStatusForm orderId={order.id} poId={po.id} status="dispatched" label="Mark dispatched" />
                    </>
                  )}
                  {po.status === 'ready' && (
                    <PoStatusForm orderId={order.id} poId={po.id} status="dispatched" label="Mark dispatched" />
                  )}
                  {['draft', 'sent', 'confirmed', 'ready'].includes(po.status) && (
                    <PoStatusForm orderId={order.id} poId={po.id} status="cancelled" label="Cancel PO" variant="outline" />
                  )}
                </div>

                {['confirmed', 'ready', 'dispatched'].includes(po.status) && (
                  <details className="mt-3 rounded-lg border border-border p-3">
                    <summary className="cursor-pointer text-sm font-medium">Record goods receipt</summary>
                    <form action="/api/orders/action" method="post" className="mt-3 space-y-2">
                      <input type="hidden" name="action" value="po-receive" />
                      <input type="hidden" name="order_id" value={order.id} />
                      <input type="hidden" name="po_id" value={po.id} />
                      {po.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-2 text-sm">
                          <input type="hidden" name="item_id" value={item.id} />
                          <span className="flex-1">
                            {item.description} ({item.received_qty}/{item.quantity})
                          </span>
                          <Input
                            name="received_qty"
                            type="number"
                            min={0}
                            step="any"
                            defaultValue={0}
                            className="w-24"
                            aria-label={`Received quantity for ${item.description}`}
                          />
                        </div>
                      ))}
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="block">
                          <span className={label}>QC status</span>
                          <select name="quality_status" className={field} defaultValue="passed">
                            <option value="pending">pending</option>
                            <option value="passed">passed</option>
                            <option value="partial">partial</option>
                            <option value="failed">failed</option>
                          </select>
                        </label>
                        <label className="block">
                          <span className={label}>Receipt notes</span>
                          <Input name="notes" placeholder="QC notes" className="mt-1" />
                        </label>
                      </div>
                      <Button type="submit" size="sm">
                        Record receipt
                      </Button>
                    </form>
                  </details>
                )}

                <details className="mt-2 rounded-lg border border-border p-3">
                  <summary className="cursor-pointer text-sm font-medium">Upload PO document</summary>
                  <form action="/api/orders/action" method="post" encType="multipart/form-data" className="mt-3 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="action" value="po-doc" />
                    <input type="hidden" name="order_id" value={order.id} />
                    <input type="hidden" name="po_id" value={po.id} />
                    <label className="block">
                      <span className={label}>Kind</span>
                      <select name="kind" className={field} defaultValue="invoice">
                        <option value="quote">quote</option>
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

        {isMerchant && suppliers.length > 0 && (
          <details className="rounded-xl border border-border p-4" open={purchaseOrders.length === 0}>
            <summary className="cursor-pointer font-medium">Create supplier purchase order</summary>
            <form action="/api/orders/action" method="post" className="mt-4 space-y-3">
              <input type="hidden" name="action" value="po-create" />
              <input type="hidden" name="order_id" value={order.id} />
              <label className="block max-w-sm">
                <span className={label}>Supplier</span>
                <select name="supplier_id" required className={field} defaultValue="">
                  <option value="" disabled>
                    Choose a supplier
                  </option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.company_name} ({s.email})
                    </option>
                  ))}
                </select>
              </label>
              <div className="space-y-2">
                <p className={label}>Lines (supplier unit cost in ₹)</p>
                {order.items.map((item, index) => (
                  <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_120px_140px]">
                    <input type="hidden" name="item_description" value={`${item.title} (order #${order.display_id})`} />
                    <p className="self-center text-sm">
                      {item.title} <span className="text-muted-foreground">× {item.quantity}</span>
                    </p>
                    <Input
                      name="item_quantity"
                      type="number"
                      min={0}
                      step="any"
                      defaultValue={item.quantity}
                      className="mt-1"
                      aria-label={`Supplier quantity for ${item.title}`}
                    />
                    <Input
                      name="item_unit_cost"
                      type="number"
                      min={0}
                      step="0.01"
                      defaultValue={index === 0 ? '' : '0'}
                      required
                      placeholder="Unit cost ₹"
                      className="mt-1"
                      aria-label={`Supplier unit cost for ${item.title}`}
                    />
                  </div>
                ))}
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <label className="block">
                  <span className={label}>Shipping cost (₹)</span>
                  <Input name="shipping_cost" type="number" min={0} step="0.01" placeholder="0" className="mt-1" />
                </label>
                <label className="block">
                  <span className={label}>Tax (₹)</span>
                  <Input name="tax_total" type="number" min={0} step="0.01" placeholder="0" className="mt-1" />
                </label>
                <label className="block">
                  <span className={label}>Expected delivery</span>
                  <Input name="expected_delivery_date" type="date" className="mt-1" />
                </label>
                <label className="block">
                  <span className={label}>Payment terms</span>
                  <Input name="payment_terms" placeholder="e.g. 30 days" className="mt-1" />
                </label>
              </div>
              <label className="block">
                <span className={label}>Notes</span>
                <Input name="notes" placeholder="Instructions for the supplier" className="mt-1" />
              </label>
              <Button type="submit" size="sm">
                Create draft PO
              </Button>
            </form>
          </details>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Expenses</h2>
          {expenses.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No manual expenses recorded.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {expenses.map((e) => (
                <li key={e.id} className="flex justify-between gap-2">
                  <span>
                    <span className="font-medium uppercase">{e.kind}</span>
                    {e.description ? ` · ${e.description}` : ''}
                  </span>
                  <span className="font-semibold">{money(e.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          {isMerchant && (
            <form action="/api/orders/action" method="post" className="mt-4 space-y-2 border-t border-border pt-3">
              <input type="hidden" name="action" value="expense" />
              <input type="hidden" name="order_id" value={order.id} />
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>Kind</span>
                  <select name="kind" className={field} defaultValue="freight">
                    <option value="freight">freight</option>
                    <option value="handling">handling</option>
                    <option value="platform_fee">platform_fee</option>
                    <option value="tax">tax</option>
                    <option value="duty">duty</option>
                    <option value="other">other</option>
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Amount (₹)</span>
                  <Input name="amount" type="number" min={0} step="0.01" required className="mt-1" />
                </label>
              </div>
              <label className="block">
                <span className={label}>Description</span>
                <Input name="description" className="mt-1" />
              </label>
              <Button type="submit" size="sm" variant="outline">
                Add expense
              </Button>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Refunds</h2>
          {refunds.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No refunds recorded.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {refunds.map((r) => (
                <li key={r.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {money(r.amount)} <span className="text-xs uppercase text-muted-foreground">{r.kind}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {r.reason} · {date(r.created_at)}
                        {r.restock ? ' · restock' : ''}
                      </p>
                    </div>
                    <Badge variant={r.status === 'processed' ? 'success' : r.status === 'rejected' ? 'error' : 'warning'}>
                      {r.status}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {r.status === 'requested' && (
                      <>
                        <RefundAction orderId={order.id} refundId={r.id} status="approved" label="Approve" />
                        <RefundAction orderId={order.id} refundId={r.id} status="rejected" label="Reject" variant="outline" />
                      </>
                    )}
                    {r.status === 'approved' && (
                      <>
                        <RefundAction orderId={order.id} refundId={r.id} status="processed" label="Process refund" />
                        <RefundAction orderId={order.id} refundId={r.id} status="rejected" label="Reject" variant="outline" />
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form action="/api/orders/action" method="post" className="mt-4 space-y-2 border-t border-border pt-3">
            <input type="hidden" name="action" value="refund-create" />
            <input type="hidden" name="order_id" value={order.id} />
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Amount (₹)</span>
                <Input name="amount" type="number" min={0} step="0.01" required className="mt-1" />
              </label>
              <label className="block">
                <span className={label}>Reason</span>
                <Input name="reason" required className="mt-1" />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="restock" value="1" />
              Restock returned items
            </label>
            <Button type="submit" size="sm" variant="outline">
              Record refund request
            </Button>
          </form>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Status history</h2>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No status changes recorded.</p>
          ) : (
            <ol className="mt-3 space-y-3 text-sm">
              {history.map((entry) => (
                <li key={entry.id} className="border-l-2 border-border pl-3">
                  <p className="font-medium">
                    {entry.status}{' '}
                    <span className="text-xs font-normal uppercase text-muted-foreground">
                      {entry.scope}
                    </span>
                  </p>
                  {entry.note && <p className="text-xs text-muted-foreground">{entry.note}</p>}
                  <p className="text-[11px] text-muted-foreground">
                    {date(entry.created_at)} · {entry.changed_by ?? 'system'}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Shipments</h2>
          {order.shipments.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Not shipped yet.</p>
          ) : (
            <ul className="mt-3 space-y-4 text-sm">
              {order.shipments.map((shipment, i) => (
                <li
                  key={shipment.id ?? `${shipment.vendor_name}-${i}`}
                  className="border-t border-border pt-3 first:border-0 first:pt-0"
                >
                  <p className="font-medium">{shipment.vendor_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {shipment.carrier} ·{' '}
                    {shipment.tracking_url ? (
                      <a
                        href={shipment.tracking_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-brand-600 underline"
                      >
                        {shipment.tracking_number}
                      </a>
                    ) : (
                      <span className="font-mono">{shipment.tracking_number}</span>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant={shipment.status === 'delivered' ? 'success' : 'warning'}>
                      {shipment.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Responsibility: {(shipment.responsibility ?? 'vendor_managed').replace(/_/g, ' ')}
                    </span>
                  </div>
                  {shipment.items && shipment.items.length > 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {shipment.items.map((item) => `${item.title} × ${item.quantity}`).join(', ')}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Items not itemised (legacy single-shipment record).
                    </p>
                  )}
                  {shipment.events && shipment.events.length > 0 && (
                    <ol className="mt-2 space-y-1 border-l border-border pl-3 text-xs">
                      {shipment.events.map((event) => (
                        <li key={event.id}>
                          <span className="font-medium">{event.status.replace(/_/g, ' ')}</span>
                          {event.location && <span> · {event.location}</span>}
                          <span className="text-muted-foreground">
                            {' '}
                            · {dateTime(event.created_at)}
                            {event.source === 'provider_webhook' ? ' · provider' : ''}
                          </span>
                          {event.note && <p className="text-muted-foreground">{event.note}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                  {shipment.id && (
                    <form
                      action="/api/orders/action"
                      method="post"
                      className="mt-3 space-y-2 rounded-lg border border-border p-3"
                    >
                      <input type="hidden" name="action" value="shipment-update" />
                      <input type="hidden" name="order_id" value={order.id} />
                      <input type="hidden" name="shipment_id" value={shipment.id} />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="text-xs">
                          Responsibility
                          <select
                            name="responsibility"
                            defaultValue={shipment.responsibility ?? 'vendor_managed'}
                            className={field}
                            aria-label={`Responsibility for shipment ${shipment.tracking_number}`}
                          >
                            <option value="vendor_managed">Vendor managed</option>
                            <option value="indikartz_managed">Indikartz managed</option>
                            <option value="combined">Combined</option>
                          </select>
                        </label>
                        <label className="text-xs">
                          Tracking status (optional)
                          <select
                            name="event_status"
                            defaultValue=""
                            className={field}
                            aria-label={`Tracking status for shipment ${shipment.tracking_number}`}
                          >
                            <option value="">No status update</option>
                            <option value="in_transit">In transit</option>
                            <option value="out_for_delivery">Out for delivery</option>
                            <option value="delivered">Delivered</option>
                            <option value="exception">Exception</option>
                            <option value="returned">Returned</option>
                          </select>
                        </label>
                      </div>
                      <Input
                        name="event_location"
                        placeholder="Location (optional)"
                        className="h-8 text-xs"
                        aria-label={`Tracking location for shipment ${shipment.tracking_number}`}
                      />
                      <Input
                        name="event_note"
                        placeholder="Note (optional)"
                        className="h-8 text-xs"
                        aria-label={`Tracking note for shipment ${shipment.tracking_number}`}
                      />
                      <Button type="submit" size="sm" variant="outline">
                        Save shipment update
                      </Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  )
}

function PoStatusForm({
  orderId,
  poId,
  status,
  label: buttonLabel,
  variant = 'outline',
}: {
  orderId: string
  poId: string
  status: string
  label: string
  variant?: 'default' | 'outline'
}) {
  return (
    <form action="/api/orders/action" method="post">
      <input type="hidden" name="action" value="po-status" />
      <input type="hidden" name="order_id" value={orderId} />
      <input type="hidden" name="po_id" value={poId} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" size="sm" variant={variant}>
        {buttonLabel}
      </Button>
    </form>
  )
}

function RefundAction({
  orderId,
  refundId,
  status,
  label: buttonLabel,
  variant = 'default',
}: {
  orderId: string
  refundId: string
  status: string
  label: string
  variant?: 'default' | 'outline'
}) {
  return (
    <form action="/api/orders/action" method="post">
      <input type="hidden" name="action" value="refund-status" />
      <input type="hidden" name="order_id" value={orderId} />
      <input type="hidden" name="refund_id" value={refundId} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" size="sm" variant={variant}>
        {buttonLabel}
      </Button>
    </form>
  )
}
