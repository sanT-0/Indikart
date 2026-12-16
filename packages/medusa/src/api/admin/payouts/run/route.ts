import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"

// TDS u/s 194-O: e-commerce operator withholds 1% of gross sales.
const TDS_RATE = 1

const raw = (n: number) => ({ value: String(Math.round(n)), precision: 20 })

// Settle every delivered vendor shipment that has no ledger row yet: split each
// vendor line item into commission + TDS + net, then group by vendor into one
// pending vendor_payout per run. Idempotent — reruns only pick up new orders.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const payoutService = req.scope.resolve("payout") as any
  const vendorService = req.scope.resolve("vendor") as any

  const shipments = await vendorService.listVendorShipments(
    { status: "delivered" },
    { take: 1000, order: { created_at: "ASC" } }
  )
  if (!shipments.length) {
    res.json({ orders_settled: 0, payouts: [] })
    return
  }

  const ledger = await payoutService.listPayoutLedgers({}, { take: 10000 })
  const settled = new Set(ledger.map((row: any) => `${row.order_id}:${row.vendor_id}`))

  // product → vendor map, so each shipment can find its own line items.
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "vendor.id"],
  })
  const vendorOfProduct = new Map<string, string>()
  for (const product of products as any[]) {
    if (product.vendor?.id) vendorOfProduct.set(product.id, product.vendor.id)
  }

  const now = new Date()
  const newLedgerRows: any[] = []
  const productIdsByVendor = new Map<string, string[]>()
  const commissionRates = new Map<string, number>()

  for (const shipment of shipments) {
    if (settled.has(`${shipment.order_id}:${shipment.vendor_id}`)) continue

    if (!commissionRates.has(shipment.vendor_id)) {
      const vendor = await vendorService.retrieveVendor(shipment.vendor_id)
      commissionRates.set(shipment.vendor_id, Number(vendor.commission_rate ?? 0))
    }

    let productIds = productIdsByVendor.get(shipment.vendor_id)
    if (!productIds) {
      const { data: vendorProducts } = await query.graph({
        entity: "product",
        fields: ["id"],
        filters: { vendor: { id: shipment.vendor_id } },
      })
      productIds = (vendorProducts as any[]).map((p) => p.id)
      productIdsByVendor.set(shipment.vendor_id, productIds)
    }

    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "items.id", "items.product_id", "items.quantity", "items.unit_price"],
      filters: { id: shipment.order_id },
    })
    const order = (orders as any[])[0]
    if (!order) continue

    const commissionRate = commissionRates.get(shipment.vendor_id) ?? 0

    for (const item of order.items ?? []) {
      if (!productIds.includes(item.product_id)) continue
      // Line-item totals aren't returned by query.graph on orders, so the
      // commission basis is unit_price × quantity.
      const sale = Math.round(Number(item.unit_price ?? 0) * Number(item.quantity ?? 0))
      if (sale <= 0) continue
      const commission = Math.round((sale * commissionRate) / 100)
      const tds = Math.round((sale * TDS_RATE) / 100)
      newLedgerRows.push({
        vendor_id: shipment.vendor_id,
        order_id: shipment.order_id,
        line_item_id: item.id,
        sale_amount: sale,
        commission_amount: commission,
        tds_amount: tds,
        net_amount: sale - commission - tds,
        payout_id: "",
        raw_sale_amount: raw(sale),
        raw_commission_amount: raw(commission),
        raw_tds_amount: raw(tds),
        raw_net_amount: raw(sale - commission - tds),
      })
    }
  }

  if (!newLedgerRows.length) {
    res.json({ orders_settled: 0, payouts: [] })
    return
  }

  const createdLedger = await payoutService.createPayoutLedgers(newLedgerRows)

  // One payout per vendor covering everything settled in this run.
  const byVendor = new Map<string, any[]>()
  for (const row of createdLedger) {
    const rows = byVendor.get(row.vendor_id) ?? []
    rows.push(row)
    byVendor.set(row.vendor_id, rows)
  }

  const payouts = []
  for (const [vendorId, rows] of byVendor) {
    const sum = (pick: (row: any) => number) => rows.reduce((acc, row) => acc + pick(row), 0)
    const payout = await payoutService.createVendorPayouts({
      vendor_id: vendorId,
      gross_amount: sum((row) => row.sale_amount),
      commission_amount: sum((row) => row.commission_amount),
      tds_amount: sum((row) => row.tds_amount),
      net_amount: sum((row) => row.net_amount),
      period_start: now,
      period_end: now,
      status: "pending",
      raw_gross_amount: raw(sum((row) => row.sale_amount)),
      raw_net_amount: raw(sum((row) => row.net_amount)),
    })
    await payoutService.updatePayoutLedgers(
      rows.map((row) => ({ id: row.id, payout_id: payout.id }))
    )
    payouts.push(payout)
  }

  await writeAudit(req, actor, {
    action: "payout.run",
    entity: "vendor_payout",
    details: { payouts: payouts.length, vendors: byVendor.size },
  })

  res.status(201).json({
    orders_settled: byVendor.size,
    payouts: payouts.map((p) => ({
      id: p.id,
      vendor_id: p.vendor_id,
      gross_amount: p.gross_amount,
      commission_amount: p.commission_amount,
      tds_amount: p.tds_amount,
      net_amount: p.net_amount,
      status: p.status,
    })),
  })
}
