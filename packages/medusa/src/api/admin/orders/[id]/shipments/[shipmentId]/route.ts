import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../../lib/admin"
import {
  parseShipmentEvent,
  parseShipmentResponsibility,
} from "../../../../../../lib/shipment-rules"
import { listShipmentEvents } from "../../../../../../lib/shipment-events"

// Operator update for one shipment: set responsibility and/or append a manual
// tracking event. Marking an event delivered also delivers the shipment so
// payout settlement sees it.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.id
  const shipmentId = req.params.shipmentId
  const body = (req.body ?? {}) as { responsibility?: unknown; event?: unknown }

  const hasResponsibility =
    body.responsibility !== undefined && body.responsibility !== null && body.responsibility !== ""
  const parsedResponsibility = hasResponsibility
    ? parseShipmentResponsibility(body.responsibility)
    : null
  if (parsedResponsibility && !parsedResponsibility.ok) {
    res.status(400).json({ message: parsedResponsibility.error })
    return
  }

  const hasEvent = body.event !== undefined && body.event !== null
  const parsedEvent = hasEvent ? parseShipmentEvent(body.event) : null
  if (parsedEvent && !parsedEvent.ok) {
    res.status(400).json({ message: parsedEvent.error })
    return
  }
  if (!parsedResponsibility && !parsedEvent) {
    res.status(400).json({ message: "Provide a responsibility or a tracking update." })
    return
  }

  const vendorService = req.scope.resolve("vendor") as any
  const [shipment] = (await vendorService.listVendorShipments({
    id: shipmentId,
    order_id: orderId,
  })) as any[]
  if (!shipment) {
    res.status(404).json({ message: "Shipment not found." })
    return
  }

  let updated = shipment
  if (parsedResponsibility?.ok) {
    updated = await vendorService.updateVendorShipments({
      id: shipmentId,
      responsibility: parsedResponsibility.value,
    })
  }

  if (parsedEvent?.ok) {
    await vendorService.createVendorShipmentEvents({
      shipment_id: shipmentId,
      ...parsedEvent.event,
      source: "manual",
    })
    const statusPatch: Record<string, any> = {}
    if (parsedEvent.event.status === "delivered") {
      statusPatch.status = "delivered"
      statusPatch.delivered_at = shipment.delivered_at ?? new Date()
    } else if (parsedEvent.event.status === "shipped" && shipment.status !== "delivered") {
      statusPatch.status = "shipped"
      statusPatch.shipped_at = shipment.shipped_at ?? new Date()
    }
    if (Object.keys(statusPatch).length) {
      updated = await vendorService.updateVendorShipments({ id: shipmentId, ...statusPatch })
    }
  }

  await writeAudit(req, actor, {
    action: "order.shipment.update",
    entity: "vendor_shipment",
    entity_id: shipmentId,
    details: {
      order_id: orderId,
      responsibility: parsedResponsibility?.ok ? parsedResponsibility.value : undefined,
      event_status: parsedEvent?.ok ? parsedEvent.event.status : undefined,
    },
  })

  const events = await listShipmentEvents(vendorService, [shipmentId])
  res.json({
    shipment: {
      ...updated,
      events: events.map((event: any) => ({
        id: event.id,
        status: event.status,
        location: event.location,
        note: event.note,
        source: event.source,
        created_at: event.created_at,
      })),
    },
  })
}
