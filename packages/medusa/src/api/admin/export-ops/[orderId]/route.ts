import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../../lib/admin"
import { cleanText } from "../../../../lib/account-rules"
import {
  defaultExportChecklist,
  exportOperationView,
  nextExportStatus,
  normalizeExportChecklist,
  parseCustomsStatus,
  parseExceptionInput,
  parseExceptionResolution,
  shipmentExceptionView,
} from "../../../../lib/export-operations"

async function ensureOperation(scope: any, orderId: string, actorEmail: string) {
  const ext = scope.resolve("order_extension") as any
  const [existing] = await ext.listExportOperations({ order_id: orderId })
  if (existing) return existing
  return ext.createExportOperations({
    order_id: orderId,
    status: "awaiting",
    checklist: defaultExportChecklist(),
    customs_status: "pending",
    updated_by: actorEmail,
  })
}

// Operator actions on one order's export pipeline: checklist, details,
// stage transition, and opening/resolving shipment exceptions.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.orderId
  const body = (req.body ?? {}) as Record<string, any>
  const action = String(body.action ?? "").trim()

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = req.scope.resolve("order_extension") as any
  const vendorService = req.scope.resolve("vendor") as any
  const { data } = await query.graph({
    entity: "order",
    fields: ["id"],
    filters: { id: orderId },
  })
  if (!data.length) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  if (action === "checklist") {
    const operation = await ensureOperation(req.scope, orderId, actor.email)
    const checklist = normalizeExportChecklist(body.checklist ?? body)
    const updated = await ext.updateExportOperations({
      id: operation.id,
      checklist,
      updated_by: actor.email,
    })
    await writeAudit(req, actor, {
      action: "export.checklist.update",
      entity: "export_operation",
      entity_id: operation.id,
      details: { order_id: orderId, checklist },
    })
    res.json({ ok: true, operation: exportOperationView(updated, orderId) })
    return
  }

  if (action === "details") {
    const operation = await ensureOperation(req.scope, orderId, actor.email)
    const customs = parseCustomsStatus(
      body.customs_status === undefined ? operation.customs_status : body.customs_status
    )
    if (!customs.ok) {
      res.status(400).json({ message: customs.error })
      return
    }
    const shippingInstructions =
      body.shipping_instructions === undefined
        ? operation.shipping_instructions
        : cleanText(body.shipping_instructions, 1000)
    const updated = await ext.updateExportOperations({
      id: operation.id,
      customs_status: customs.value,
      shipping_instructions: shippingInstructions,
      updated_by: actor.email,
    })
    await writeAudit(req, actor, {
      action: "export.details.update",
      entity: "export_operation",
      entity_id: operation.id,
      details: {
        order_id: orderId,
        customs_status: customs.value,
        shipping_instructions: shippingInstructions,
      },
    })
    res.json({ ok: true, operation: exportOperationView(updated, orderId) })
    return
  }

  if (action === "status") {
    const operation = await ensureOperation(req.scope, orderId, actor.email)
    const open = (await ext.listShipmentExceptions({
      order_id: orderId,
      status: "open",
    })) as any[]
    const target = String(body.status ?? "").trim()
    const transition = nextExportStatus(operation.status, target, {
      checklist: operation.checklist,
      openExceptions: open.length,
    })
    if (!transition.ok) {
      res.status(400).json({ message: transition.error })
      return
    }
    const now = new Date()
    const patch: Record<string, any> = {
      id: operation.id,
      status: transition.status,
      updated_by: actor.email,
    }
    if (transition.stamps.approved) {
      patch.approved_by = actor.email
      patch.approved_at = now
    }
    if (transition.stamps.dispatched) patch.dispatched_at = now
    if (transition.stamps.delivered) patch.delivered_at = now
    const updated = await ext.updateExportOperations(patch)
    await ext.createOrderStatusHistories({
      order_id: orderId,
      scope: "export",
      status: transition.status,
      note: `Export stage moved from ${operation.status} to ${transition.status}`,
      changed_by: actor.email,
    })
    await writeAudit(req, actor, {
      action: "export.status.update",
      entity: "export_operation",
      entity_id: operation.id,
      details: { order_id: orderId, from: operation.status, to: transition.status },
    })
    res.json({ ok: true, operation: exportOperationView(updated, orderId) })
    return
  }

  if (action === "exception-open") {
    const shipments = (await vendorService.listVendorShipments({ order_id: orderId })) as any[]
    const parsed = parseExceptionInput(
      body,
      shipments.map((shipment) => shipment.id)
    )
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.error })
      return
    }
    const created = await ext.createShipmentExceptions({
      order_id: orderId,
      shipment_id: parsed.value.shipment_id,
      kind: parsed.value.kind,
      status: "open",
      note: parsed.value.note,
      reported_by: actor.email,
    })
    await ext.createOrderStatusHistories({
      order_id: orderId,
      scope: "shipment",
      status: `exception:${parsed.value.kind}`,
      note: parsed.value.note,
      changed_by: actor.email,
    })
    await writeAudit(req, actor, {
      action: "export.exception.create",
      entity: "shipment_exception",
      entity_id: created.id,
      details: {
        order_id: orderId,
        shipment_id: parsed.value.shipment_id,
        kind: parsed.value.kind,
        note: parsed.value.note,
      },
    })
    res.status(201).json({ ok: true, exception: shipmentExceptionView(created) })
    return
  }

  if (action === "exception-resolve") {
    const exceptionId = String(body.exception_id ?? "").trim()
    if (!exceptionId) {
      res.status(400).json({ message: "Exception is required." })
      return
    }
    const [existing] = (await ext.listShipmentExceptions({
      id: exceptionId,
      order_id: orderId,
    })) as any[]
    if (!existing) {
      res.status(404).json({ message: "Exception not found for this order." })
      return
    }
    if (existing.status === "resolved") {
      res.status(409).json({ message: "This exception is already resolved." })
      return
    }
    const parsed = parseExceptionResolution(body.resolution)
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.error })
      return
    }
    const updated = await ext.updateShipmentExceptions({
      id: exceptionId,
      status: "resolved",
      resolution: parsed.resolution,
      resolved_by: actor.email,
      resolved_at: new Date(),
    })
    await ext.createOrderStatusHistories({
      order_id: orderId,
      scope: existing.shipment_id ? "shipment" : "export",
      status: "exception_resolved",
      note: parsed.resolution,
      changed_by: actor.email,
    })
    await writeAudit(req, actor, {
      action: "export.exception.resolve",
      entity: "shipment_exception",
      entity_id: exceptionId,
      details: { order_id: orderId, resolution: parsed.resolution },
    })
    res.json({ ok: true, exception: shipmentExceptionView(updated) })
    return
  }

  res.status(400).json({ message: "Unknown export operation action." })
}
