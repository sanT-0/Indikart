// Supplier purchase-order lifecycle helpers (validation lives in purchase-orders-rules).
import {
  canPoTransition,
  nextSupplierPoNumber,
  bigFields,
  syncSupplierCostExpense,
  writeOrderStatus,
} from "./business-models"
import { poTotals } from "./purchase-orders-rules"
import type { PoItemInput } from "./purchase-orders-rules"

export {
  parsePoItems,
  parsePoDocument,
  poTotals,
  PO_DOC_MAX_BYTES,
  PO_DOC_MIME,
} from "./purchase-orders-rules"
export type { PoItemInput } from "./purchase-orders-rules"

export async function createSupplierPurchaseOrder(
  scope: any,
  input: {
    order_id: string
    supplier_id: string
    items: PoItemInput[]
    shipping_cost?: number
    tax_total?: number
    expected_delivery_date?: Date | null
    payment_terms?: string | null
    notes?: string | null
    created_by?: string | null
  }
) {
  const supplierService = scope.resolve("supplier") as any
  const totals = poTotals(input.items, input.shipping_cost, input.tax_total)
  const number = await nextSupplierPoNumber(scope)
  const po = await supplierService.createSupplierPurchaseOrders({
    number,
    order_id: input.order_id,
    supplier_id: input.supplier_id,
    status: "draft",
    currency_code: "inr",
    ...bigFields("subtotal", totals.subtotal),
    ...bigFields("shipping_cost", totals.shipping_cost),
    ...bigFields("tax_total", totals.tax_total),
    ...bigFields("total", totals.total),
    expected_delivery_date: input.expected_delivery_date ?? null,
    payment_terms: input.payment_terms ?? null,
    notes: input.notes ?? null,
    created_by: input.created_by ?? null,
  })
  const items = await supplierService.createSupplierPurchaseItems(
    input.items.map((item) => ({
      purchase_order_id: po.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      description: item.description,
      quantity: item.quantity,
      unit_code: item.unit_code,
      ...bigFields("unit_cost", item.unit_cost),
      ...bigFields("line_total", Math.round(item.unit_cost * item.quantity)),
      received_qty: 0,
    }))
  )
  return { po, items }
}

export async function updateSupplierPoStatus(
  scope: any,
  input: { po_id: string; status: string; actor: "admin" | "supplier"; actorId?: string | null; note?: string | null }
) {
  const supplierService = scope.resolve("supplier") as any
  let po: any
  try {
    po = await supplierService.retrieveSupplierPurchaseOrder(input.po_id)
  } catch {
    return { ok: false as const, status: 404, error: "Purchase order not found." }
  }
  if (input.status === "received") {
    return { ok: false as const, status: 400, error: "Use the goods receipt action to mark items received." }
  }
  if (!canPoTransition(po.status, input.status, input.actor)) {
    return { ok: false as const, status: 409, error: `Cannot move a ${po.status} purchase order to ${input.status}.` }
  }
  const now = new Date()
  const updated = await supplierService.updateSupplierPurchaseOrders({
    id: po.id,
    status: input.status,
    ...(input.status === "confirmed" ? { confirmed_at: now } : {}),
    ...(input.status === "dispatched" ? { dispatched_at: now } : {}),
  })
  await syncSupplierCostExpense(scope, updated)
  if (input.status === "dispatched") {
    await feedSupplierDispatch(scope, updated)
  }
  return { ok: true as const, po: updated }
}

// Supplier dispatch feed (Phase 6 task 5): a dispatched purchase order feeds
// the order's shipment timeline — an in_transit event on every vendor shipment
// for the order (buyer tracking + admin order detail) plus an order-status
// history row so the dispatch is visible even before a shipment exists.
async function feedSupplierDispatch(scope: any, po: any) {
  const vendorService = scope.resolve("vendor") as any
  const shipments = (await vendorService.listVendorShipments({ order_id: po.order_id })) as any[]
  for (const shipment of shipments) {
    await vendorService.createVendorShipmentEvents({
      shipment_id: shipment.id,
      status: "in_transit",
      location: null,
      note: `Supplier PO ${po.number} dispatched`,
      source: "provider_webhook",
    })
  }
  await writeOrderStatus(scope, {
    order_id: po.order_id,
    scope: "shipment",
    status: "in_transit",
    note: `Supplier PO ${po.number} dispatched`,
    changed_by: "supplier_dispatch_feed",
  })
}
