import { ADMIN_ROLES, requireAdminRole } from "../../../../lib/admin"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { ensureOrderBusinessModel, numVal } from "../../../../lib/business-models"
import { groupShipmentEvents, listShipmentEvents } from "../../../../lib/shipment-events"
import {
  exportOperationView,
  shipmentExceptionView,
} from "../../../../lib/export-operations"

const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

// Admin order detail: Phase 3 snapshots plus Phase 5 model, finance, POs, expenses and refunds.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any
  const payoutService = req.scope.resolve("payout") as any
  const supplierService = req.scope.resolve("supplier") as any
  const orderExtension = req.scope.resolve("order_extension") as any
  const orderId = req.params.id

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "currency_code",
      "total",
      "item_total",
      "shipping_total",
      "tax_total",
      "email",
      "customer_id",
      "metadata",
      "shipping_address.first_name",
      "shipping_address.last_name",
      "shipping_address.address_1",
      "shipping_address.city",
      "shipping_address.province",
      "shipping_address.postal_code",
      "shipping_address.country_code",
      "items.id",
      "items.title",
      "items.product_title",
      "items.product_id",
      "items.variant_id",
      "items.quantity",
      "items.unit_price",
      "items.total",
    ],
    filters: { id: orderId },
  })
  const order = (data as any[])[0]
  if (!order) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const [finances, lineExtensions, history, shipments] = await Promise.all([
    orderExtension.listOrderFinances({ order_id: order.id }),
    orderExtension.listOrderLineExtensions({ order_id: order.id }),
    orderExtension.listOrderStatusHistories({ order_id: order.id }),
    vendorService.listVendorShipments({ order_id: order.id }),
  ])

  // Lazy-create/backfill the model row for orders placed before Phase 5.
  const businessModel = await ensureOrderBusinessModel(req.scope, order.id)
  const [
    modelHistory,
    expenses,
    merchantFinances,
    refunds,
    ledger,
    acceptances,
    purchaseOrders,
    suppliers,
    vendors,
    payouts,
    adjustments,
    exportOperations,
    shipmentExceptions,
  ] = await Promise.all([
    orderExtension.listOrderModelHistories({ order_id: order.id }),
    orderExtension.listOrderExpenses({ order_id: order.id }),
    orderExtension.listMerchantOrderFinances({ order_id: order.id }),
    orderExtension.listOrderRefunds({ order_id: order.id }),
    payoutService.listPayoutLedgers({ order_id: order.id }),
    vendorService.listVendorOrderAcceptances({ order_id: order.id }),
    supplierService.listSupplierPurchaseOrders({ order_id: order.id }),
    supplierService.listSuppliers({}, { take: 500 }),
    vendorService.listVendors({}, { take: 500 }),
    payoutService.listVendorPayouts({}, { take: 1000 }),
    payoutService.listSettlementAdjustments({ order_id: order.id }),
    orderExtension.listExportOperations({ order_id: order.id }),
    orderExtension.listShipmentExceptions({ order_id: order.id }),
  ])

  const refundList = (refunds ?? []) as any[]
  const refundItems = refundList.length
    ? ((await orderExtension.listOrderRefundItems({
        refund_id: { $in: refundList.map((r) => r.id) },
      })) as any[])
    : []
  const poIds = (purchaseOrders as any[]).map((p) => p.id)
  const [poItems, poDocs, receipts] = poIds.length
    ? await Promise.all([
        supplierService.listSupplierPurchaseItems({ purchase_order_id: { $in: poIds } }),
        supplierService.listSupplierPODocuments({ purchase_order_id: { $in: poIds } }),
        supplierService.listGoodsReceipts({ purchase_order_id: { $in: poIds } }),
      ])
    : [[], [], []]

  const refundIds = new Set((refunds as any[]).map((r) => r.id))
  const supplierName = new Map((suppliers as any[]).map((s) => [s.id, s.company_name]))
  const vendorName = new Map((vendors as any[]).map((v) => [v.id, v.company_name]))
  const payoutById = new Map((payouts as any[]).map((p) => [p.id, p]))
  const finance = (finances as any[])[0] ?? null
  const lineExtByItem = new Map((lineExtensions as any[]).map((row) => [row.order_line_item_id, row]))
  const shipmentIds = (shipments as any[]).map((s) => s.id)
  const [shipmentItems, shipmentEvents] = await Promise.all([
    shipmentIds.length
      ? ((await vendorService.listVendorShipmentItems({
          shipment_id: { $in: shipmentIds },
        })) as any[])
      : [],
    listShipmentEvents(vendorService, shipmentIds),
  ])
  const shipmentItemsByShipment = new Map<string, any[]>()
  for (const row of shipmentItems) {
    const rows = shipmentItemsByShipment.get(row.shipment_id) ?? []
    rows.push(row)
    shipmentItemsByShipment.set(row.shipment_id, rows)
  }
  const shipmentEventsByShipment = groupShipmentEvents(shipmentEvents)
  const lineTitle = new Map<string, string>(
    (order.items ?? []).map((item: any) => [item.id, item.title ?? item.product_title ?? item.id])
  )

  const mapMoney = (row: any, fields: string[]) => {
    const out: Record<string, any> = {}
    for (const field of fields) out[field] = numVal(row[field])
    return out
  }

  res.json({
    order: {
      id: order.id,
      display_id: order.display_id,
      status: order.status,
      created_at: order.created_at,
      currency_code: order.currency_code,
      total: numVal(order.total),
      item_total: numVal(order.item_total),
      shipping_total: numVal(order.shipping_total),
      tax_total: numVal(order.tax_total),
      email: order.email,
      shipping_address: order.shipping_address ?? null,
      items: (order.items ?? []).map((item: any) => ({
        id: item.id,
        title: item.title ?? item.product_title,
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        unit_price: numVal(item.unit_price),
        total: lineTotal(item),
        line_extension: lineExtByItem.get(item.id) ?? null,
      })),
      shipments: (shipments as any[]).map((s) => ({
        id: s.id,
        vendor_id: s.vendor_id,
        vendor_name: vendorName.get(s.vendor_id) ?? "Unknown vendor",
        carrier: s.carrier,
        tracking_number: s.tracking_number,
        tracking_url: s.tracking_url,
        status: s.status,
        responsibility: s.responsibility ?? "vendor_managed",
        shipped_at: s.shipped_at,
        delivered_at: s.delivered_at,
        items: (shipmentItemsByShipment.get(s.id) ?? []).map((row) => ({
          order_line_item_id: row.order_line_item_id,
          title: lineTitle.get(row.order_line_item_id) ?? row.order_line_item_id,
          quantity: row.quantity,
        })),
        events: (shipmentEventsByShipment.get(s.id) ?? []).map((event) => ({
          id: event.id,
          status: event.status,
          location: event.location,
          note: event.note,
          source: event.source,
          created_at: event.created_at,
        })),
      })),
    },
    finance: finance
      ? {
          charge_currency: finance.currency_code,
          display_currency: finance.display_currency_code,
          exchange_rate: finance.exchange_rate,
          rate_source: finance.rate_source,
          destination_country_code: finance.snapshot?.destination_country_code ?? null,
          business_model: finance.business_model,
          seller_type: finance.seller_type,
          settlement_responsibility: finance.settlement_responsibility,
          breakdown: {
            product_total: numVal(finance.product_total),
            shipping_total: numVal(finance.shipping_total),
            handling_total: numVal(finance.handling_total),
            tax_total: numVal(finance.tax_total),
            duty_estimate: numVal(finance.duty_estimate),
            grand_total: numVal(finance.grand_total),
          },
          display_totals: finance.snapshot?.display_totals ?? null,
          snapshot: finance.snapshot ?? null,
        }
      : null,
    business_model: businessModel
      ? {
          id: businessModel.id,
          order_id: businessModel.order_id,
          model: businessModel.model,
          status: businessModel.status,
          assigned_by: businessModel.assigned_by,
          assigned_at: businessModel.assigned_at,
          locked_by: businessModel.locked_by,
          locked_at: businessModel.locked_at,
          previous_model: businessModel.previous_model,
          change_reason: businessModel.change_reason,
        }
      : null,
    model_history: (modelHistory as any[])
      .sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime())
      .map((h) => ({
        id: h.id,
        from_model: h.from_model,
        to_model: h.to_model,
        reason: h.reason,
        changed_by: h.changed_by,
        changed_email: h.changed_email,
        changed_at: h.changed_at,
      })),
    merchant_finance: merchantFinances.length
      ? {
          ...mapMoney(merchantFinances[0], [
            "revenue",
            "supplier_cost",
            "shipping_expense",
            "handling_expense",
            "other_expenses",
            "refunds",
            "adjustments",
            "gross_margin",
          ]),
          currency_code: merchantFinances[0].currency_code,
          margin_pct: merchantFinances[0].margin_pct,
          computed_at: merchantFinances[0].computed_at,
          snapshot: merchantFinances[0].snapshot,
        }
      : null,
    marketplace_ledger: (ledger as any[]).map((row) => ({
      id: row.id,
      vendor_id: row.vendor_id,
      vendor_name: vendorName.get(row.vendor_id) ?? null,
      line_item_id: row.line_item_id,
      ...mapMoney(row, ["sale_amount", "commission_amount", "tds_amount", "net_amount"]),
      payout_id: row.payout_id || null,
      payout_status: payoutById.get(row.payout_id)?.status ?? null,
      status: row.status,
      business_model: row.business_model,
      currency_code: row.currency_code,
      refund_id: row.refund_id ?? null,
    })),
    vendor_acceptances: (acceptances as any[]).map((a) => ({
      id: a.id,
      vendor_id: a.vendor_id,
      vendor_name: vendorName.get(a.vendor_id) ?? null,
      status: a.status,
      accepted_at: a.accepted_at,
      rejected_reason: a.rejected_reason,
    })),
    supplier_purchase_orders: (purchaseOrders as any[])
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((po) => ({
        id: po.id,
        number: po.number,
        order_id: po.order_id,
        supplier_id: po.supplier_id,
        supplier_name: supplierName.get(po.supplier_id) ?? null,
        status: po.status,
        currency_code: po.currency_code,
        ...mapMoney(po, ["subtotal", "shipping_cost", "tax_total", "total"]),
        expected_delivery_date: po.expected_delivery_date,
        payment_terms: po.payment_terms,
        notes: po.notes,
        confirmed_at: po.confirmed_at,
        dispatched_at: po.dispatched_at,
        metadata: po.metadata,
        created_at: po.created_at,
        items: (poItems as any[])
          .filter((i) => i.purchase_order_id === po.id)
          .map((i) => ({
            id: i.id,
            product_id: i.product_id,
            variant_id: i.variant_id,
            description: i.description,
            quantity: i.quantity,
            unit_code: i.unit_code,
            ...mapMoney(i, ["unit_cost", "line_total"]),
            received_qty: i.received_qty,
          })),
        documents: (poDocs as any[])
          .filter((d) => d.purchase_order_id === po.id)
          .map((d) => ({
            id: d.id,
            kind: d.kind,
            original_name: d.original_name,
            mime_type: d.mime_type,
            size_bytes: d.size_bytes,
            uploaded_by: d.uploaded_by,
            created_at: d.created_at,
          })),
        receipts: (receipts as any[])
          .filter((r) => r.purchase_order_id === po.id)
          .map((r) => ({
            id: r.id,
            received_at: r.received_at,
            received_by: r.received_by,
            quality_status: r.quality_status,
            notes: r.notes,
          })),
      })),
    expenses: (expenses as any[])
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((e) => ({
        id: e.id,
        purchase_order_id: e.purchase_order_id,
        kind: e.kind,
        ...mapMoney(e, ["amount"]),
        currency_code: e.currency_code,
        description: e.description,
        incurred_at: e.incurred_at,
        created_by: e.created_by,
        created_at: e.created_at,
      })),
    refunds: (refunds as any[])
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((r) => ({
        id: r.id,
        order_id: r.order_id,
        business_model: r.business_model,
        ...mapMoney(r, ["amount"]),
        currency_code: r.currency_code,
        reason: r.reason,
        kind: r.kind,
        status: r.status,
        requested_by_type: r.requested_by_type,
        requested_by_id: r.requested_by_id,
        approved_by: r.approved_by,
        approved_at: r.approved_at,
        provider: r.provider,
        provider_refund_ref: r.provider_refund_ref,
        processed_at: r.processed_at,
        restock: r.restock,
        notes: r.notes,
        created_at: r.created_at,
        items: (refundItems as any[])
          .filter((i) => i.refund_id === r.id)
          .map((i) => ({
            id: i.id,
            order_line_item_id: i.order_line_item_id,
            quantity: i.quantity,
            amount: numVal(i.amount),
          })),
      })),
    suppliers: (suppliers as any[]).map((s) => ({
      id: s.id,
      company_name: s.company_name,
      email: s.email,
      linked_vendor_id: s.linked_vendor_id,
    })),
    vendors: (vendors as any[]).map((v) => ({
      id: v.id,
      company_name: v.company_name,
      gstin: v.gstin,
      commission_rate: v.commission_rate,
    })),
    settlement_adjustments: (adjustments as any[]).map((a) => ({
      id: a.id,
      vendor_id: a.vendor_id,
      vendor_name: vendorName.get(a.vendor_id) ?? null,
      payout_id: a.payout_id,
      refund_id: a.refund_id,
      ...mapMoney(a, ["amount"]),
      reason: a.reason,
      created_by: a.created_by,
      created_at: a.created_at,
    })),
    export_operation: exportOperationView((exportOperations as any[])[0], order.id),
    shipment_exceptions: (shipmentExceptions as any[])
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map(shipmentExceptionView),
    line_extensions: lineExtensions,
    status_history: (history as any[]).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    ),
  })
}
