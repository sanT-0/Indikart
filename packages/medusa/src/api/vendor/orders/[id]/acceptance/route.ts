import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { cleanText } from "../../../../../lib/account-rules"
import { queueOrderNotification, writeOrderStatus } from "../../../../../lib/business-models"

// Marketplace vendors accept or reject a new order (one row per order + vendor).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const body = (req.body ?? {}) as Record<string, any>
  const status = String(body.status ?? "").trim()
  const reason = cleanText(body.reason, 500)
  if (!["accepted", "rejected"].includes(status)) {
    res.status(400).json({ message: "status must be accepted or rejected." })
    return
  }
  if (status === "rejected" && !reason) {
    res.status(400).json({ message: "A reason is required to reject an order." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any
  const orderId = req.params.id

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { vendor: { id: vendorId } },
  })
  const productIds = (products as any[]).map((p) => p.id)
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "items.product_id"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  if (!order || !(order.items ?? []).some((item: any) => productIds.includes(item.product_id))) {
    res.status(404).json({ message: "Order not found." })
    return
  }
  const orderExtension = req.scope.resolve("order_extension") as any
  const [modelRow] = (await orderExtension.listOrderBusinessModels({ order_id: orderId })) as any[]
  let model = modelRow?.model
  if (!model) {
    const [finance] = (await orderExtension.listOrderFinances({ order_id: orderId })) as any[]
    model = finance?.business_model
  }
  if (model === "merchant_exporter") {
    res.status(409).json({
      message: "Merchant-exporter orders are fulfilled by Indikartz and do not require vendor acceptance.",
    })
    return
  }

  const [existing] = (await vendorService.listVendorOrderAcceptances({
    order_id: orderId,
    vendor_id: vendorId,
  })) as any[]
  const payload = {
    status,
    accepted_at: status === "accepted" ? new Date() : null,
    rejected_reason: status === "rejected" ? reason : null,
  }
  const acceptance = existing
    ? await vendorService.updateVendorOrderAcceptances({ id: existing.id, ...payload })
    : await vendorService.createVendorOrderAcceptances({ order_id: orderId, vendor_id: vendorId, ...payload })

  await writeOrderStatus(req.scope, {
    order_id: orderId,
    scope: "order",
    status: `vendor_${status}`,
    note: status === "rejected" ? `Vendor rejected: ${reason}` : "Vendor accepted the order",
    changed_by: `vendor:${vendorId}`,
  })
  await queueOrderNotification(req.scope, {
    template: `order.vendor_${status}`,
    recipient_type: "admin",
    recipient_email: process.env.RFQ_ADMIN_EMAIL || process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
    subject: `Order #${order.display_id} ${status} by vendor`,
    payload: { order_id: orderId, vendor_id: vendorId, status, reason },
    entity_type: "order",
    entity_id: orderId,
  })
  res.status(existing ? 200 : 201).json({ acceptance })
}
