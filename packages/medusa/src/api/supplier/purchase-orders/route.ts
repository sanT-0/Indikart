import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Purchase orders addressed to the signed-in supplier.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const supplierId = (req as any).auth_context?.actor_id as string | undefined
  if (!supplierId) {
    res.status(401).json({ message: "Not authenticated as a supplier." })
    return
  }

  const supplierService = req.scope.resolve("supplier") as any
  const orders = (await supplierService.listSupplierPurchaseOrders(
    { supplier_id: supplierId },
    { take: 200, order: { created_at: "DESC" } }
  )) as any[]
  const poIds = orders.map((po) => po.id)

  const [items, docs, receipts] = poIds.length
    ? await Promise.all([
        supplierService.listSupplierPurchaseItems({ purchase_order_id: { $in: poIds } }),
        supplierService.listSupplierPODocuments({ purchase_order_id: { $in: poIds } }),
        supplierService.listGoodsReceipts({ purchase_order_id: { $in: poIds } }),
      ])
    : [[], [], []]

  res.json({
    purchase_orders: orders.map((po) => ({
      id: po.id,
      number: po.number,
      order_id: po.order_id,
      status: po.status,
      currency_code: po.currency_code,
      subtotal: Number(po.subtotal ?? 0),
      shipping_cost: Number(po.shipping_cost ?? 0),
      tax_total: Number(po.tax_total ?? 0),
      total: Number(po.total ?? 0),
      expected_delivery_date: po.expected_delivery_date,
      payment_terms: po.payment_terms,
      notes: po.notes,
      confirmed_at: po.confirmed_at,
      dispatched_at: po.dispatched_at,
      created_at: po.created_at,
      items: (items as any[])
        .filter((i) => i.purchase_order_id === po.id)
        .map((i) => ({
          id: i.id,
          description: i.description,
          quantity: i.quantity,
          unit_code: i.unit_code,
          unit_cost: Number(i.unit_cost ?? 0),
          line_total: Number(i.line_total ?? 0),
          received_qty: i.received_qty,
        })),
      documents: (docs as any[])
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
  })
}
