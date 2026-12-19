// Responsibility + manual tracking-event validation (Phase 6 task 1).
export const SHIPMENT_RESPONSIBILITIES = [
  "vendor_managed",
  "indikartz_managed",
  "combined",
] as const
export type ShipmentResponsibility = (typeof SHIPMENT_RESPONSIBILITIES)[number]

export const SHIPMENT_EVENT_STATUSES = [
  "packed",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "exception",
  "returned",
] as const

const cleanOptional = (value: unknown, max: number): string | null => {
  const text = String(value ?? "").trim()
  return text ? text.slice(0, max) : null
}

export function parseShipmentResponsibility(
  raw: unknown
): { ok: true; value: ShipmentResponsibility } | { ok: false; error: string } {
  const value = String(raw ?? "").trim()
  if (!(SHIPMENT_RESPONSIBILITIES as readonly string[]).includes(value)) {
    return { ok: false, error: "Responsibility must be vendor_managed, indikartz_managed or combined." }
  }
  return { ok: true, value: value as ShipmentResponsibility }
}

export function parseShipmentEvent(
  raw: unknown
): {
  ok: true
  event: { status: string; location: string | null; note: string | null }
} | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Enter a valid tracking update." }
  }
  const row = raw as Record<string, unknown>
  const status = String(row.status ?? "").trim().toLowerCase()
  if (!(SHIPMENT_EVENT_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, error: "Tracking status is not recognised." }
  }
  return {
    ok: true,
    event: {
      status,
      location: cleanOptional(row.location, 120),
      note: cleanOptional(row.note, 500),
    },
  }
}

// Pure multi-shipment helpers (Phase 6 task 1). No framework imports; unit-tested.
export type ShipmentRecord = { id: string }
export type ShipmentItemRecord = { order_line_item_id: string; quantity: number }
export type OrderLineRecord = { id: string; quantity: number }

const EPS = 1e-6

// Remaining-to-ship math: a legacy shipment with no item rows covers the whole
// order; otherwise quantities are summed per order line across shipments.
export function shippedQtyByLine(
  lines: OrderLineRecord[],
  shipments: ShipmentRecord[],
  itemsByShipment: Map<string, ShipmentItemRecord[]>
): Map<string, number> {
  const shipped = new Map<string, number>()
  for (const shipment of shipments) {
    const rows = itemsByShipment.get(shipment.id) ?? []
    if (!rows.length) {
      const full = new Map<string, number>()
      for (const line of lines) full.set(line.id, Number(line.quantity))
      return full
    }
    for (const row of rows) {
      shipped.set(
        row.order_line_item_id,
        (shipped.get(row.order_line_item_id) ?? 0) + Number(row.quantity ?? 0)
      )
    }
  }
  return shipped
}

export function parseShipmentItems(
  raw: unknown,
  lines: { id: string; remaining: number }[]
): { ok: true; items: { order_line_item_id: string; quantity: number }[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: "Select at least one item and quantity to ship." }
  }
  const byId = new Map(lines.map((line) => [line.id, line]))
  const seen = new Set<string>()
  const items: { order_line_item_id: string; quantity: number }[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") {
      return { ok: false, error: "Invalid shipment item." }
    }
    const row = entry as Record<string, unknown>
    const lineId = String(row.order_line_item_id ?? "").trim()
    const line = byId.get(lineId)
    if (!line) return { ok: false, error: "Shipment item is not part of this order." }
    if (seen.has(lineId)) return { ok: false, error: "Duplicate order line in shipment." }
    seen.add(lineId)
    const quantity = Number(row.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return { ok: false, error: "Shipment quantities must be positive." }
    }
    if (quantity > Math.max(0, line.remaining) + EPS) {
      return {
        ok: false,
        error: `Only ${Math.max(0, line.remaining)} remain unshipped for this item.`,
      }
    }
    items.push({ order_line_item_id: lineId, quantity })
  }
  return { ok: true, items }
}

// Lines fully covered by the delivered shipments passed in.
export function deliveredLineIds(
  lines: OrderLineRecord[],
  shipments: ShipmentRecord[],
  itemsByShipment: Map<string, ShipmentItemRecord[]>
): string[] {
  const shipped = shippedQtyByLine(lines, shipments, itemsByShipment)
  return lines
    .filter((line) => (shipped.get(line.id) ?? 0) + EPS >= Number(line.quantity))
    .map((line) => line.id)
}
