import test from "node:test"
import assert from "node:assert/strict"
import {
  deliveredLineIds,
  parseShipmentEvent,
  parseShipmentItems,
  parseShipmentResponsibility,
  shippedQtyByLine,
} from "./shipment-rules.ts"

const lines = [
  { id: "li1", quantity: 5 },
  { id: "li2", quantity: 2 },
]

test("shipment item validation enforces remaining quantities and uniqueness", () => {
  const ok = parseShipmentItems(
    [{ order_line_item_id: "li1", quantity: 3 }],
    [
      { id: "li1", remaining: 5 },
      { id: "li2", remaining: 0 },
    ]
  )
  assert.equal(ok.ok, true)
  if (ok.ok) assert.deepEqual(ok.items, [{ order_line_item_id: "li1", quantity: 3 }])

  const remaining = [
    { id: "li1", remaining: 2 },
    { id: "li2", remaining: 2 },
  ]
  assert.equal(parseShipmentItems([], remaining).ok, false)
  assert.equal(parseShipmentItems([{ order_line_item_id: "nope", quantity: 1 }], remaining).ok, false)
  assert.equal(parseShipmentItems([{ order_line_item_id: "li1", quantity: 0 }], remaining).ok, false)
  assert.equal(parseShipmentItems([{ order_line_item_id: "li1", quantity: 3 }], remaining).ok, false)
  assert.equal(parseShipmentItems([{ order_line_item_id: "li2", quantity: 1 }], remaining).ok, true)
  assert.equal(
    parseShipmentItems(
      [
        { order_line_item_id: "li1", quantity: 1 },
        { order_line_item_id: "li1", quantity: 1 },
      ],
      remaining
    ).ok,
    false
  )
})

test("split shipments accumulate quantities per line", () => {
  const shipments = [{ id: "s1" }, { id: "s2" }]
  const itemsByShipment = new Map([
    ["s1", [{ order_line_item_id: "li1", quantity: 3 }]],
    ["s2", [{ order_line_item_id: "li1", quantity: 2 }]],
  ])
  const shipped = shippedQtyByLine(lines, shipments, itemsByShipment)
  assert.equal(shipped.get("li1"), 5)
  assert.equal(shipped.get("li2") ?? 0, 0)
  assert.deepEqual(deliveredLineIds(lines, shipments, itemsByShipment), ["li1"])
})

test("legacy shipment with no item rows covers every line", () => {
  const shipments = [{ id: "legacy" }]
  const itemsByShipment = new Map<string, { order_line_item_id: string; quantity: number }[]>()
  const shipped = shippedQtyByLine(lines, shipments, itemsByShipment)
  assert.equal(shipped.get("li1"), 5)
  assert.equal(shipped.get("li2"), 2)
  assert.deepEqual(deliveredLineIds(lines, shipments, itemsByShipment), ["li1", "li2"])
})

test("partial delivered shipment does not settle a line", () => {
  const shipments = [{ id: "s1" }]
  const itemsByShipment = new Map([
    ["s1", [{ order_line_item_id: "li1", quantity: 4 }]],
  ])
  assert.deepEqual(deliveredLineIds(lines, shipments, itemsByShipment), [])
})

test("shipment responsibility only accepts the three configured owners", () => {
  assert.deepEqual(parseShipmentResponsibility("vendor_managed"), {
    ok: true,
    value: "vendor_managed",
  })
  assert.equal(parseShipmentResponsibility("combined").ok, true)
  assert.equal(parseShipmentResponsibility("indikartz_managed").ok, true)
  assert.equal(parseShipmentResponsibility("vendor").ok, false)
  assert.equal(parseShipmentResponsibility("").ok, false)
})

test("tracking event validation trims and caps free text", () => {
  const parsed = parseShipmentEvent({
    status: " IN_TRANSIT ",
    location: " Jaipur ",
    note: "x".repeat(600),
  })
  assert.equal(parsed.ok, true)
  if (parsed.ok) {
    assert.equal(parsed.event.status, "in_transit")
    assert.equal(parsed.event.location, "Jaipur")
    assert.equal(parsed.event.note?.length, 500)
  }
  assert.equal(parseShipmentEvent({ status: "lost" }).ok, false)
  assert.equal(parseShipmentEvent(null).ok, false)
})
