import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { parseReviewInput } from "../../../lib/reviews"

// Post-delivery product review submission. Customer auth comes from the
// /store/reviews middleware matcher. Gates: the order belongs to the buyer,
// at least one shipment on it is delivered, the product is part of the order,
// and the buyer has not already reviewed this product on this order.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer to write a review." })
    return
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const parsed = parseReviewInput(body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const { rating, title, body: reviewBody, order_line_item_id } = parsed.input

  const orderId = String(body.order_id ?? "").trim()
  const productId = String(body.product_id ?? "").trim()
  if (!orderId || !productId) {
    res.status(400).json({ message: "order_id and product_id are required." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any
  const catalog = req.scope.resolve("catalog_extension") as any

  // Order must belong to this buyer.
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "customer_id", "status", "email", "items.id", "items.product_id", "items.title"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  if (!order || order.customer_id !== customerId) {
    res.status(404).json({ message: "Order not found." })
    return
  }
  if (["canceled", "returns_requested"].includes(String(order.status))) {
    res.status(409).json({ message: "This order cannot be reviewed." })
    return
  }

  // The product must be part of the order.
  const orderProductIds = new Set((order.items ?? []).map((item: any) => String(item.product_id)))
  if (!orderProductIds.has(productId)) {
    res.status(400).json({ message: "That product is not part of this order." })
    return
  }
  if (order_line_item_id) {
    const lineIds = new Set((order.items ?? []).map((item: any) => String(item.id)))
    if (!lineIds.has(order_line_item_id)) {
      res.status(400).json({ message: "Unknown order line." })
      return
    }
  }

  // At least one delivered shipment on the order (order-level gate).
  const shipments = (await vendorService.listVendorShipments({ order_id: orderId })) as any[]
  if (!shipments.some((s) => s.status === "delivered")) {
    res.status(409).json({ message: "You can review once your order has been delivered." })
    return
  }

  // One review per buyer per product per order.
  const existing = (await catalog.listProductReviews({
    customer_id: customerId,
    order_id: orderId,
    product_id: productId,
  })) as any[]
  if (existing.length) {
    res.status(409).json({ message: "You already reviewed this product for this order." })
    return
  }

  // Resolve the product's vendor from the product-vendor link.
  const { data: linked } = await query.graph({
    entity: "product",
    fields: ["id", "vendor.id"],
    filters: { id: productId },
  })
  const vendorId = (linked as any[])[0]?.vendor?.id ?? null

  const review = await catalog.createProductReviews({
    product_id: productId,
    vendor_id: vendorId,
    order_id: orderId,
    order_line_item_id,
    customer_id: customerId,
    customer_email: order.email ?? String((req as any).auth_context?.email ?? ""),
    rating,
    title,
    body: reviewBody,
    status: "pending",
  })
  res.status(201).json({ review: { ...review, status: review.status } })
}
