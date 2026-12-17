import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { parseShipmentEvent, parseShipmentItems, shippedQtyByLine } from "../../../../../lib/shipment-rules"
import { queueOrderNotification } from "../../../../../lib/business-models"

// Vendor marks their share of an order shipped (or delivered) with tracking.
// With `items`, a new split shipment is created; without, one shipment row per
// order + vendor is updated (legacy single-shipment behavior).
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
    shipment_id?: string
    items?: unknown
    event?: unknown
  }

  const carrier = String(body.carrier ?? "").trim().slice(0, 60)
  const trackingNumber = String(body.tracking_number ?? "").trim().slice(0, 80)
  const trackingUrl = String(body.tracking_url ?? "").trim().slice(0, 500)
  let status = String(body.status ?? "shipped")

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

  const parsedEvent = body.event !== undefined ? parseShipmentEvent(body.event) : null
  if (parsedEvent && !parsedEvent.ok) {
    res.status(400).json({ message: parsedEvent.error })
    return
  }
  if (parsedEvent?.ok && parsedEvent.event.status === "delivered") status = "delivered"

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any

  const addEvent = async (
    shipmentId: string,
    event: { status: string; location: string | null; note: string | null }
  ) => {
    await vendorService.createVendorShipmentEvents({
      shipment_id: shipmentId,
      ...event,
      source: "manual",
    })
  }
  const eventsFor = async (shipmentId: string) =>
    (await vendorService.listVendorShipmentEvents(
      { shipment_id: shipmentId },
      { order: { created_at: "ASC" } }
    )) as any[]

  // Buyer emails for shipment milestones. queueOutbox dedupes per
  // template + order, so split shipments still send one email per milestone.
  const notifyShipmentMilestone = async (status: string) => {
    const template = status === "delivered" ? "order.delivered" : "order.dispatched"
    if (status !== "shipped" && status !== "delivered") return
    if (!order?.email) return
    await queueOrderNotification(req.scope, {
      template,
      recipient_type: "buyer",
      recipient_email: order.email,
      subject:
        status === "delivered"
          ? `Order #${order.display_id ?? order.id} delivered`
          : `Order #${order.display_id ?? order.id} shipped`,
      payload: { order_id: order.id, display_id: order.display_id, carrier, tracking_number: trackingNumber },
      entity_type: "order",
      entity_id: orderId,
    })
  }

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { vendor: { id: vendorId } },
  })
  const productIds = (products as any[]).map((p) => p.id)

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "items.id", "items.product_id", "items.quantity"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  const vendorLines = (order?.items ?? []).filter((item: any) => productIds.includes(item.product_id))

  if (!order || !vendorLines.length) {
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
      message: "Merchant-exporter orders are fulfilled by Indikartz and cannot be shipped from the vendor portal.",
    })
    return
  }
  const [acceptance] = (await vendorService.listVendorOrderAcceptances({
    order_id: orderId,
    vendor_id: vendorId,
  })) as any[]
  if (!acceptance || acceptance.status !== "accepted") {
    res.status(409).json({ message: "Accept this order before adding a shipment." })
    return
  }

  const existing = (await vendorService.listVendorShipments(
    { order_id: orderId, vendor_id: vendorId },
    { order: { created_at: "ASC" } }
  )) as any[]
  const existingIds = existing.map((s) => s.id)
  const existingItems: any[] = existingIds.length
    ? await vendorService.listVendorShipmentItems({ shipment_id: { $in: existingIds } })
    : []
  const itemsByShipment = new Map<string, any[]>()
  for (const row of existingItems) {
    const rows = itemsByShipment.get(row.shipment_id) ?? []
    rows.push(row)
    itemsByShipment.set(row.shipment_id, rows)
  }

  const shipmentId = String(body.shipment_id ?? "").trim()
  if (shipmentId) {
    const target = existing.find((s) => s.id === shipmentId)
    if (!target) {
      res.status(404).json({ message: "Shipment not found." })
      return
    }
    const payload: Record<string, any> = {
      carrier,
      tracking_number: trackingNumber,
      status,
      shipped_at: target.shipped_at ?? new Date(),
      delivered_at: status === "delivered" ? target.delivered_at ?? new Date() : null,
    }
    if (body.tracking_url !== undefined) payload.tracking_url = trackingUrl || null
    const shipment = await vendorService.updateVendorShipments({ id: target.id, ...payload })
    if (parsedEvent?.ok) await addEvent(target.id, parsedEvent.event)
    else if (target.status !== status) {
      await addEvent(target.id, { status, location: null, note: null })
    }
    await notifyShipmentMilestone(status)
    const events = await eventsFor(target.id)
    res.json({
      shipment: { ...shipment, items: itemsByShipment.get(target.id) ?? [], events },
    })
    return
  }

  if (body.items !== undefined) {
    const shipped = shippedQtyByLine(vendorLines, existing, itemsByShipment)
    const parsed = parseShipmentItems(
      body.items,
      vendorLines.map((line: any) => ({
        id: line.id,
        remaining: Number(line.quantity ?? 0) - (shipped.get(line.id) ?? 0),
      }))
    )
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.error })
      return
    }
    const shipment = await vendorService.createVendorShipments({
      order_id: orderId,
      vendor_id: vendorId,
      carrier,
      tracking_number: trackingNumber,
      tracking_url: trackingUrl || null,
      status,
      shipped_at: new Date(),
      delivered_at: status === "delivered" ? new Date() : null,
    })
    const items = await vendorService.createVendorShipmentItems(
      parsed.items.map((item) => ({ ...item, shipment_id: shipment.id }))
    )
    if (parsedEvent?.ok) await addEvent(shipment.id, parsedEvent.event)
    else await addEvent(shipment.id, { status, location: null, note: null })
    await notifyShipmentMilestone(status)
    const events = await eventsFor(shipment.id)
    res.status(201).json({ shipment: { ...shipment, items, events } })
    return
  }

  // Legacy path: update the first shipment or create a whole-order shipment.
  const target = existing[0]
  const payload: Record<string, any> = {
    carrier,
    tracking_number: trackingNumber,
    status,
    shipped_at: target?.shipped_at ?? new Date(),
    delivered_at: status === "delivered" ? target?.delivered_at ?? new Date() : null,
  }
  // Don't erase a saved tracking link when the caller omits the field.
  if (body.tracking_url !== undefined) payload.tracking_url = trackingUrl || null

  const shipment = target
    ? await vendorService.updateVendorShipments({ id: target.id, ...payload })
    : await vendorService.createVendorShipments({ order_id: orderId, vendor_id: vendorId, ...payload })

  if (parsedEvent?.ok) await addEvent(shipment.id, parsedEvent.event)
  else if (!target || target.status !== status) {
    await addEvent(shipment.id, { status, location: null, note: null })
  }
  await notifyShipmentMilestone(status)
  const events = await eventsFor(shipment.id)

  res.status(target ? 200 : 201).json({
    shipment: { ...shipment, items: itemsByShipment.get(shipment.id) ?? [], events },
  })
}
