// Pure rules for Phase 6 export operations + shipment exceptions.

export const EXPORT_OPERATION_STATUSES = [
  "awaiting",
  "docs_approved",
  "dispatched",
  "delivered",
] as const
export type ExportOperationStatus = (typeof EXPORT_OPERATION_STATUSES)[number]

export const EXPORT_CHECKLIST_KEYS = [
  "commercial_invoice",
  "packing_list",
  "certificate_of_origin",
  "kyc_verified",
] as const
export type ExportChecklistKey = (typeof EXPORT_CHECKLIST_KEYS)[number]
export type ExportChecklist = Record<ExportChecklistKey, boolean>

export const EXPORT_CUSTOMS_STATUSES = ["pending", "cleared", "held"] as const
export type ExportCustomsStatus = (typeof EXPORT_CUSTOMS_STATUSES)[number]

export const SHIPMENT_EXCEPTION_KINDS = [
  "delayed",
  "damaged",
  "lost",
  "customs_hold",
] as const
export type ShipmentExceptionKind = (typeof SHIPMENT_EXCEPTION_KINDS)[number]

export const SHIPMENT_EXCEPTION_STATUSES = ["open", "resolved"] as const
export type ShipmentExceptionStatus = (typeof SHIPMENT_EXCEPTION_STATUSES)[number]

const truthy = (value: unknown): boolean =>
  value === true || value === 1 || value === "1" || value === "true" || value === "on"

export function defaultExportChecklist(): ExportChecklist {
  return {
    commercial_invoice: false,
    packing_list: false,
    certificate_of_origin: false,
    kyc_verified: false,
  }
}

export function normalizeExportChecklist(raw: unknown): ExportChecklist {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const out = defaultExportChecklist()
  for (const key of EXPORT_CHECKLIST_KEYS) out[key] = truthy(source[key])
  return out
}

export function exportChecklistComplete(checklist: unknown): boolean {
  const normalized = normalizeExportChecklist(checklist)
  return EXPORT_CHECKLIST_KEYS.every((key) => normalized[key])
}

export function nextExportStatus(
  currentRaw: unknown,
  targetRaw: unknown,
  input: { checklist: unknown; openExceptions?: number }
):
  | {
      ok: true
      status: ExportOperationStatus
      stamps: { approved?: boolean; dispatched?: boolean; delivered?: boolean }
    }
  | { ok: false; error: string } {
  const current = String(currentRaw ?? "").trim()
  const target = String(targetRaw ?? "").trim()
  if (!(EXPORT_OPERATION_STATUSES as readonly string[]).includes(current)) {
    return { ok: false, error: "Current export status is not recognised." }
  }
  if (!(EXPORT_OPERATION_STATUSES as readonly string[]).includes(target)) {
    return { ok: false, error: "Target export status must be docs_approved, dispatched or delivered." }
  }
  if (target === current) {
    return { ok: false, error: "This order is already in that export stage." }
  }
  const currentIndex = EXPORT_OPERATION_STATUSES.indexOf(current as ExportOperationStatus)
  const targetIndex = EXPORT_OPERATION_STATUSES.indexOf(target as ExportOperationStatus)
  if (targetIndex !== currentIndex + 1) {
    return {
      ok: false,
      error: "Move export status step by step: awaiting → docs approved → dispatched → delivered.",
    }
  }
  if (target === "docs_approved" && !exportChecklistComplete(input.checklist)) {
    return { ok: false, error: "Tick every document checklist item before approving documents." }
  }
  if (
    (target === "dispatched" || target === "delivered") &&
    Number(input.openExceptions ?? 0) > 0
  ) {
    return {
      ok: false,
      error: `Resolve ${input.openExceptions} open exception${Number(input.openExceptions) === 1 ? "" : "s"} before marking this order ${target === "dispatched" ? "dispatched" : "delivered"}.`,
    }
  }
  return {
    ok: true,
    status: target as ExportOperationStatus,
    stamps: {
      approved: target === "docs_approved",
      dispatched: target === "dispatched",
      delivered: target === "delivered",
    },
  }
}

export function parseCustomsStatus(
  raw: unknown
): { ok: true; value: ExportCustomsStatus } | { ok: false; error: string } {
  const value = String(raw ?? "").trim().toLowerCase()
  if (!(EXPORT_CUSTOMS_STATUSES as readonly string[]).includes(value)) {
    return { ok: false, error: "Customs status must be pending, cleared or held." }
  }
  return { ok: true, value: value as ExportCustomsStatus }
}

const cleanNote = (value: unknown, max: number): string =>
  String(value ?? "").trim().slice(0, max)

export function parseExceptionInput(
  raw: unknown,
  shipmentIds?: string[]
): {
  ok: true
  value: {
    kind: ShipmentExceptionKind
    note: string
    shipment_id: string | null
  }
} | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Enter a valid shipment exception." }
  }
  const row = raw as Record<string, unknown>
  const kind = String(row.kind ?? "").trim().toLowerCase()
  if (!(SHIPMENT_EXCEPTION_KINDS as readonly string[]).includes(kind)) {
    return {
      ok: false,
      error: "Exception type must be delayed, damaged, lost or customs_hold.",
    }
  }
  const note = cleanNote(row.note, 500)
  if (!note) return { ok: false, error: "Describe the exception before saving." }
  const shipmentId = String(row.shipment_id ?? "").trim() || null
  if (shipmentId && shipmentIds && !shipmentIds.includes(shipmentId)) {
    return { ok: false, error: "Shipment is not part of this order." }
  }
  return {
    ok: true,
    value: { kind: kind as ShipmentExceptionKind, note, shipment_id: shipmentId },
  }
}

export function parseExceptionResolution(
  raw: unknown
): { ok: true; resolution: string } | { ok: false; error: string } {
  const resolution = cleanNote(raw, 500)
  if (!resolution) return { ok: false, error: "Record how the exception was resolved." }
  return { ok: true, resolution }
}

export function exportOperationView(row: any, orderId: string) {
  return {
    id: row?.id ?? null,
    order_id: orderId,
    status: row?.status ?? "awaiting",
    checklist: normalizeExportChecklist(row?.checklist),
    shipping_instructions: row?.shipping_instructions ?? null,
    customs_status: row?.customs_status ?? "pending",
    approved_by: row?.approved_by ?? null,
    approved_at: row?.approved_at ?? null,
    dispatched_at: row?.dispatched_at ?? null,
    delivered_at: row?.delivered_at ?? null,
    updated_by: row?.updated_by ?? null,
    updated_at: row?.updated_at ?? null,
  }
}

export function shipmentExceptionView(row: any) {
  return {
    id: row.id,
    order_id: row.order_id,
    shipment_id: row.shipment_id ?? null,
    kind: row.kind,
    status: row.status ?? "open",
    note: row.note,
    resolution: row.resolution ?? null,
    reported_by: row.reported_by ?? null,
    resolved_by: row.resolved_by ?? null,
    resolved_at: row.resolved_at ?? null,
    created_at: row.created_at,
  }
}

