import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { createSupplierPurchaseOrder, parsePoItems } from "../../../../../lib/purchase-orders"
import { ensureOrderBusinessModel } from "../../../../../lib/business-models"
import { cleanText } from "../../../../../lib/account-rules"

// Admin creates a draft supplier purchase order for a merchant-exporter order.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.id
  const body = (req.body ?? {}) as Record<string, unknown>
  const supplierId = cleanText(body.supplier_id, 100)
  if (!supplierId) {
    res.status(400).json({ message: "supplier_id is required." })
    return
  }

  const parsed = parsePoItems(body.items)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const shippingCost = Number(body.shipping_cost ?? 0)
  const taxTotal = Number(body.tax_total ?? 0)
  if (!Number.isFinite(shippingCost) || shippingCost < 0 || !Number.isFinite(taxTotal) || taxTotal < 0) {
    res.status(400).json({ message: "shipping_cost and tax_total must be non-negative amounts." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const supplierService = req.scope.resolve("supplier") as any
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id"],
    filters: { id: orderId },
  })
  if (!orders.length) {
    res.status(404).json({ message: "Order not found." })
    return
  }
  const model = await ensureOrderBusinessModel(req.scope, orderId)
  if (model?.model !== "merchant_exporter") {
    res.status(409).json({ message: "Supplier purchase orders apply to merchant-exporter orders only." })
    return
  }
  try {
    await supplierService.retrieveSupplier(supplierId)
  } catch {
    res.status(404).json({ message: "Supplier not found." })
    return
  }

  let expectedDelivery: Date | null = null
  if (typeof body.expected_delivery_date === "string" && body.expected_delivery_date.trim()) {
    const parsedDate = new Date(body.expected_delivery_date)
    if (Number.isNaN(parsedDate.getTime())) {
      res.status(400).json({ message: "expected_delivery_date is not a valid date." })
      return
    }
    expectedDelivery = parsedDate
  }

  const { po, items } = await createSupplierPurchaseOrder(req.scope, {
    order_id: orderId,
    supplier_id: supplierId,
    items: parsed.items,
    shipping_cost: shippingCost,
    tax_total: taxTotal,
    expected_delivery_date: expectedDelivery,
    payment_terms: cleanText(body.payment_terms, 500),
    notes: cleanText(body.notes, 1000),
    created_by: actor.email,
  })

  await writeAudit(req, actor, {
    action: "supplier_po.create",
    entity: "supplier_purchase_order",
    entity_id: po.id,
    details: { order_id: orderId, number: po.number, supplier_id: supplierId, total: po.total },
  })

  res.status(201).json({ purchase_order: { ...po, items } })
}
