import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"
import {
  marketplaceSplit,
  numVal,
  processedRefundRatio,
  raw as rawBig,
} from "../../../../lib/business-models"
import { deliveredLineIds } from "../../../../lib/shipment-rules"

// TDS u/s 194-O: e-commerce operator withholds 1% of gross sales.
const TDS_RATE = 1

const raw = (n: number) => rawBig(n)

// Settle every fully delivered vendor line item not yet in the ledger: split
// into commission + TDS + net, then group by vendor into one pending
// vendor_payout per run. Split shipments settle a line only once its full
// quantity has been delivered. Idempotent — reruns only pick up new lines.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const payoutService = req.scope.resolve("payout") as any
  const vendorService = req.scope.resolve("vendor") as any
  const ext = req.scope.resolve("order_extension") as any

  const shipments = await vendorService.listVendorShipments(
    { status: "delivered" },
    { take: 1000, order: { created_at: "ASC" } }
  )
  if (!shipments.length) {
    res.json({ orders_settled: 0, payouts: [] })
    return
  }

  const ledger = await payoutService.listPayoutLedgers({}, { take: 10000 })
  const settledLineIds = new Set(ledger.map((row: any) => row.line_item_id))

  // Clawbacks from refunds on already-paid ledger rows are carried into the
  // vendor's next payout cycle, oldest first.
  const adjustments = (await payoutService.listSettlementAdjustments({}, { take: 10000 })) as any[]
  const openAdjustmentsByVendor = new Map<string, any[]>()
  for (const row of adjustments) {
    if (row.applied_payout_id) continue
    const rows = openAdjustmentsByVendor.get(row.vendor_id) ?? []
    rows.push(row)
    openAdjustmentsByVendor.set(row.vendor_id, rows)
  }

  const orderIds = [...new Set(shipments.map((s: any) => s.order_id))] as string[]
  const [models, finances, shipmentItems, ordersResult, products] = await Promise.all([
    ext.listOrderBusinessModels({ order_id: { $in: orderIds } }),
    ext.listOrderFinances({ order_id: { $in: orderIds } }),
    vendorService.listVendorShipmentItems({ shipment_id: { $in: shipments.map((s: any) => s.id) } }),
    query.graph({
      entity: "order",
      fields: ["id", "total", "items.id", "items.product_id", "items.quantity", "items.unit_price"],
      filters: { id: { $in: orderIds } },
    }),
    query.graph({ entity: "product", fields: ["id", "vendor.id"] }),
  ])
  const modelByOrder = new Map<string, string>((models as any[]).map((m) => [m.order_id, m.model]))
  const financeByOrder = new Map<string, any>((finances as any[]).map((f) => [f.order_id, f]))
  const itemsByShipment = new Map<string, any[]>()
  for (const row of shipmentItems as any[]) {
    const rows = itemsByShipment.get(row.shipment_id) ?? []
    rows.push(row)
    itemsByShipment.set(row.shipment_id, rows)
  }
  const orderById = new Map<string, any>(((ordersResult as any).data ?? []).map((o: any) => [o.id, o]))

  // product → vendor map, so each delivery can find its own line items.
  const vendorOfProduct = new Map<string, string>()
  for (const product of products.data as any[]) {
    if (product.vendor?.id) vendorOfProduct.set(product.id, product.vendor.id)
  }

  const now = new Date()
  const newLedgerRows: any[] = []
  const commissionRates = new Map<string, number>()
  const refundRatios = new Map<string, number>()

  for (const order of orderById.values()) {
    // Merchant-exporter orders are settled through supplier POs + margin, not commission.
    if (modelByOrder.get(order.id) === "merchant_exporter") continue
    const finance = financeByOrder.get(order.id)
    const orderTotal = numVal(finance?.grand_total) || Number(order.total ?? 0)
    const orderShipments = shipments.filter((s: any) => s.order_id === order.id)
    const vendorIds = [...new Set(orderShipments.map((s: any) => s.vendor_id))] as string[]

    for (const vendorId of vendorIds) {
      const vendorLines = (order.items ?? []).filter(
        (item: any) => vendorOfProduct.get(item.product_id) === vendorId
      )
      if (!vendorLines.length) continue
      const delivered = new Set(
        deliveredLineIds(
          vendorLines,
          orderShipments.filter((s: any) => s.vendor_id === vendorId),
          itemsByShipment
        )
      )
      const lines = vendorLines.filter(
        (item: any) => delivered.has(item.id) && !settledLineIds.has(item.id)
      )
      if (!lines.length) continue

      let commissionRate = commissionRates.get(vendorId)
      if (commissionRate === undefined) {
        const vendor = await vendorService.retrieveVendor(vendorId)
        commissionRate = Number(vendor.commission_rate ?? 0)
        commissionRates.set(vendorId, commissionRate)
      }

      let refundRatio = refundRatios.get(order.id)
      if (refundRatio === undefined) {
        refundRatio = await processedRefundRatio(req.scope, order.id, orderTotal)
        refundRatios.set(order.id, refundRatio)
      }
      if (refundRatio >= 1) continue

      for (const item of lines) {
        // Line-item totals aren't returned by query.graph on orders, so the
        // commission basis is unit_price × quantity, reduced for processed refunds.
        const gross = Math.round(Number(item.unit_price ?? 0) * Number(item.quantity ?? 0))
        const sale = Math.round(gross * (1 - refundRatio))
        if (sale <= 0) continue
        const split = marketplaceSplit(sale, commissionRate, TDS_RATE)
        newLedgerRows.push({
          vendor_id: vendorId,
          order_id: order.id,
          line_item_id: item.id,
          sale_amount: split.sale,
          commission_amount: split.commission,
          tds_amount: split.tds,
          net_amount: split.net,
          payout_id: "",
          status: "pending",
          currency_code: finance?.currency_code ?? "inr",
          business_model: "marketplace",
          raw_sale_amount: raw(split.sale),
          raw_commission_amount: raw(split.commission),
          raw_tds_amount: raw(split.tds),
          raw_net_amount: raw(split.net),
        })
      }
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
    const pendingAdjustments = openAdjustmentsByVendor.get(vendorId) ?? []
    const adjustmentTotal = pendingAdjustments.reduce((acc, row) => acc + numVal(row.amount), 0)
    const payoutNet = sum((row) => row.net_amount) + adjustmentTotal
    const payout = await payoutService.createVendorPayouts({
      vendor_id: vendorId,
      gross_amount: sum((row) => row.sale_amount),
      commission_amount: sum((row) => row.commission_amount),
      tds_amount: sum((row) => row.tds_amount),
      net_amount: payoutNet,
      period_start: now,
      period_end: now,
      status: "pending",
      raw_gross_amount: raw(sum((row) => row.sale_amount)),
      raw_net_amount: raw(payoutNet),
    })
    await payoutService.updatePayoutLedgers(
      rows.map((row) => ({ id: row.id, payout_id: payout.id }))
    )
    if (pendingAdjustments.length) {
      await payoutService.updateSettlementAdjustments(
        pendingAdjustments.map((row) => ({ id: row.id, applied_payout_id: payout.id }))
      )
    }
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
