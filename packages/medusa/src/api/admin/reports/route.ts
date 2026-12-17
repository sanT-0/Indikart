import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../lib/admin"
import { numVal } from "../../../lib/business-models"
import {
  adjustmentsCsv,
  isReportCsvDataset,
  ledgerCsv,
  merchantOrdersCsv,
  payoutsCsv,
  summaryCsv,
} from "../../../lib/report-csv"

// Phase 5 finance reports: marketplace commissions vs merchant-exporter margins.
// `?format=csv&dataset=summary|ledger|adjustments|payouts|merchant_orders`
// streams the same data as CSV (Phase 8 finance export).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "finance"]))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = req.scope.resolve("order_extension") as any
  const payoutService = req.scope.resolve("payout") as any
  const supplierService = req.scope.resolve("supplier") as any
  const vendorService = req.scope.resolve("vendor") as any

  const [models, ledger, adjustments, payouts, merchantRows, purchaseOrders, refunds, vendors, suppliers] =
    await Promise.all([
      ext.listOrderBusinessModels({}, { take: 5000 }),
      payoutService.listPayoutLedgers({}, { take: 10000 }),
      payoutService.listSettlementAdjustments({}, { take: 10000 }),
      payoutService.listVendorPayouts({}, { take: 2000 }),
      ext.listMerchantOrderFinances({}, { take: 5000 }),
      supplierService.listSupplierPurchaseOrders({}, { take: 5000 }),
      ext.listOrderRefunds({}, { take: 5000 }),
      vendorService.listVendors({}, { take: 1000 }),
      supplierService.listSuppliers({}, { take: 1000 }),
    ])
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "created_at", "email", "currency_code"],
  })
  const orderById = new Map((orders as any[]).map((o) => [o.id, o]))
  const vendorName = new Map((vendors as any[]).map((v) => [v.id, v.company_name]))
  const supplierName = new Map((suppliers as any[]).map((s) => [s.id, s.company_name]))

  const modelCounts = { marketplace: 0, merchant_exporter: 0, unassigned: 0 }
  for (const row of models as any[]) {
    if (row.model === "merchant_exporter") modelCounts.merchant_exporter++
    else if (row.model === "marketplace") modelCounts.marketplace++
    else modelCounts.unassigned++
  }

  const ledgerRows = (ledger as any[]).filter((row) => row.business_model !== "merchant_exporter")
  const sumLedger = (field: string) => ledgerRows.reduce((sum, row) => sum + numVal(row[field]), 0)
  const sales = sumLedger("sale_amount")
  const commission = sumLedger("commission_amount")
  const tds = sumLedger("tds_amount")
  const ledgerNet = sumLedger("net_amount")
  const adjustmentTotal = (adjustments as any[]).reduce((sum, row) => sum + numVal(row.amount), 0)
  const payoutTotals = (payouts as any[]).reduce(
    (acc, p) => {
      const key = String(p.status ?? "pending")
      acc[key] = acc[key] ?? { count: 0, gross: 0, commission: 0, tds: 0, net: 0 }
      acc[key].count++
      acc[key].gross += numVal(p.gross_amount)
      acc[key].commission += numVal(p.commission_amount)
      acc[key].tds += numVal(p.tds_amount)
      acc[key].net += numVal(p.net_amount)
      return acc
    },
    {} as Record<string, any>
  )
  const marketplaceRefunds = (refunds as any[]).filter(
    (r) => r.business_model === "marketplace" && r.status === "processed"
  )

  const merchantOrders = (merchantRows as any[]).map((row) => {
    const order = orderById.get(row.order_id)
    return {
      order_id: row.order_id,
      display_id: order?.display_id ?? null,
      email: order?.email ?? null,
      currency_code: row.currency_code,
      revenue: numVal(row.revenue),
      supplier_cost: numVal(row.supplier_cost),
      shipping_expense: numVal(row.shipping_expense),
      handling_expense: numVal(row.handling_expense),
      other_expenses: numVal(row.other_expenses),
      refunds: numVal(row.refunds),
      adjustments: numVal(row.adjustments),
      gross_margin: numVal(row.gross_margin),
      margin_pct: Number(row.margin_pct ?? 0),
      computed_at: row.computed_at,
    }
  })
  const sumMerchant = (field: string) => merchantOrders.reduce((sum, row: any) => sum + Number(row[field] ?? 0), 0)
  const merchantRefunds = (refunds as any[]).filter(
    (r) => r.business_model === "merchant_exporter" && r.status === "processed"
  )

  // CSV export branch — same loaded data, no second query pass.
  const format = String(req.query.format ?? "").trim().toLowerCase()
  const dataset = String(req.query.dataset ?? "").trim().toLowerCase()
  if (format === "csv") {
    if (!isReportCsvDataset(dataset)) {
      res.status(400).json({ message: "Unknown dataset. Use summary, ledger, adjustments, payouts or merchant_orders." })
      return
    }
    let csv: string
    if (dataset === "summary") {
      csv = summaryCsv({
        generatedAt: new Date().toISOString(),
        models: modelCounts,
        marketplace: {
          sales_amount: sales,
          commission_total: commission,
          tds_total: tds,
          ledger_net_total: ledgerNet,
          settlement_adjustments: adjustmentTotal,
          adjusted_net_payable: ledgerNet + adjustmentTotal,
          refunds_processed_total: marketplaceRefunds.reduce((sum, r) => sum + numVal(r.amount), 0),
        },
        merchant: {
          revenue: sumMerchant("revenue"),
          supplier_cost: sumMerchant("supplier_cost"),
          shipping_expense: sumMerchant("shipping_expense"),
          handling_expense: sumMerchant("handling_expense"),
          other_expenses: sumMerchant("other_expenses"),
          refunds: sumMerchant("refunds"),
          gross_margin: sumMerchant("gross_margin"),
          margin_pct: sumMerchant("revenue") > 0 ? sumMerchant("gross_margin") / sumMerchant("revenue") : 0,
          refunds_processed_total: merchantRefunds.reduce((sum, r) => sum + numVal(r.amount), 0),
          purchase_orders_total: (purchaseOrders as any[]).reduce(
            (sum, po) => sum + (["confirmed", "ready", "dispatched", "received"].includes(po.status) ? numVal(po.total) : 0),
            0
          ),
        },
      })
    } else if (dataset === "ledger") {
      csv = ledgerCsv(ledgerRows)
    } else if (dataset === "adjustments") {
      csv = adjustmentsCsv(
        (adjustments as any[]).map((row) => ({ ...row, vendor_name: vendorName.get(row.vendor_id) ?? null }))
      )
    } else if (dataset === "payouts") {
      csv = payoutsCsv((payouts as any[]).map((p) => ({ ...p, vendor_name: vendorName.get(p.vendor_id) ?? null })))
    } else {
      csv = merchantOrdersCsv(merchantOrders)
    }
    res.setHeader("content-type", "text/csv; charset=utf-8")
    res.setHeader("content-disposition", `attachment; filename="indikartz-reports-${dataset}.csv"`)
    res.setHeader("cache-control", "no-store")
    res.send(csv)
    return
  }

  res.json({
    generated_at: new Date().toISOString(),
    models: modelCounts,
    marketplace: {
      orders: modelCounts.marketplace,
      sales_amount: sales,
      commission_total: commission,
      tds_total: tds,
      ledger_net_total: ledgerNet,
      settlement_adjustments: adjustmentTotal,
      adjusted_net_payable: ledgerNet + adjustmentTotal,
      refunds_processed_total: marketplaceRefunds.reduce((sum, r) => sum + numVal(r.amount), 0),
      payouts_by_status: payoutTotals,
      ledger: ledgerRows
        .slice()
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 100)
        .map((row) => ({
          id: row.id,
          order_id: row.order_id,
          display_id: orderById.get(row.order_id)?.display_id ?? null,
          vendor_id: row.vendor_id,
          vendor_name: vendorName.get(row.vendor_id) ?? null,
          sale_amount: numVal(row.sale_amount),
          commission_amount: numVal(row.commission_amount),
          tds_amount: numVal(row.tds_amount),
          net_amount: numVal(row.net_amount),
          payout_id: row.payout_id || null,
          status: row.status,
          business_model: row.business_model,
          currency_code: row.currency_code,
        })),
      settlement_adjustments_list: (adjustments as any[])
        .slice()
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 100)
        .map((row) => ({
          id: row.id,
          vendor_id: row.vendor_id,
          vendor_name: vendorName.get(row.vendor_id) ?? null,
          payout_id: row.payout_id ?? null,
          order_id: row.order_id ?? null,
          refund_id: row.refund_id ?? null,
          amount: numVal(row.amount),
          reason: row.reason,
          created_at: row.created_at,
        })),
    },
    merchant_exporter: {
      orders: modelCounts.merchant_exporter,
      revenue: sumMerchant("revenue"),
      supplier_cost: sumMerchant("supplier_cost"),
      shipping_expense: sumMerchant("shipping_expense"),
      handling_expense: sumMerchant("handling_expense"),
      other_expenses: sumMerchant("other_expenses"),
      refunds: sumMerchant("refunds"),
      adjustments: sumMerchant("adjustments"),
      gross_margin: sumMerchant("gross_margin"),
      margin_pct:
        sumMerchant("revenue") > 0
          ? Math.round((sumMerchant("gross_margin") / sumMerchant("revenue")) * 10000) / 10000
          : 0,
      refunds_processed_total: merchantRefunds.reduce((sum, r) => sum + numVal(r.amount), 0),
      purchase_orders_by_status: (purchaseOrders as any[]).reduce((acc: Record<string, number>, po: any) => {
        acc[po.status] = (acc[po.status] ?? 0) + 1
        return acc
      }, {}),
      purchase_orders_total: (purchaseOrders as any[]).reduce(
        (sum, po) => sum + (["confirmed", "ready", "dispatched", "received"].includes(po.status) ? numVal(po.total) : 0),
        0
      ),
      orders_detail: merchantOrders
        .slice()
        .sort((a, b) => String(b.computed_at ?? "").localeCompare(String(a.computed_at ?? "")))
        .slice(0, 100),
    },
  })
}
