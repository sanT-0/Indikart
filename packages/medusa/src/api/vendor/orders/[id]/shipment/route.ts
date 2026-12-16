import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Vendor marks their share of an order shipped (or delivered) with tracking.
// One shipment row per order + vendor, so it can be updated later.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const orderId = req.params.id
  const body = req.body as {
    carrier?: string
    tracking_number?: string
    tracking_url?: string
    status?: string
  }

  const carrier = String(body.carrier ?? "").trim().slice(0, 60)
  const trackingNumber = String(body.tracking_number ?? "").trim().slice(0, 80)
  const trackingUrl = String(body.tracking_url ?? "").trim().slice(0, 500)
  const status = String(body.status ?? "shipped")

  if (carrier.length < 2) {
    res.status(400).json({ message: "Courier name is required." })
    return
  }
  if (trackingNumber.length < 3) {
    res.status(400).json({ message: "Tracking number is required." })
    return
  }
  if (trackingUrl && !/^https?:\/\//i.test(trackingUrl)) {
    res.status(400).json({ message: "Tracking link must start with http:// or https://." })
    return
  }
  if (!["shipped", "delivered"].includes(status)) {
    res.status(400).json({ message: "Status must be shipped or delivered." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { vendor: { id: vendorId } },
  })
  const productIds = (products as any[]).map((p) => p.id)

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "items.product_id"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  const belongsToVendor =
    order?.items?.some((item: any) => productIds.includes(item.product_id)) ?? false

  if (!order || !belongsToVendor) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const [existing] = await vendorService.listVendorShipments({
    order_id: orderId,
    vendor_id: vendorId,
  })

  const payload: Record<string, any> = {
    carrier,
    tracking_number: trackingNumber,
    status,
    shipped_at: existing?.shipped_at ?? new Date(),
    delivered_at: status === "delivered" ? new Date() : null,
  }
  // Don't erase a saved tracking link when the caller omits the field.
  if (body.tracking_url !== undefined) payload.tracking_url = trackingUrl || null

  const shipment = existing
    ? await vendorService.updateVendorShipments({ id: existing.id, ...payload })
    : await vendorService.createVendorShipments({
        order_id: orderId,
        vendor_id: vendorId,
        ...payload,
      })

  res.status(existing ? 200 : 201).json({ shipment })
}
