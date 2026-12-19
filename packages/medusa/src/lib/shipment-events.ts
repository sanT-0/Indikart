// Shared shipment-event helpers used by the vendor, admin and buyer routes.
export async function listShipmentEvents(vendorService: any, shipmentIds: string[]) {
  if (!shipmentIds.length) return []
  return (await vendorService.listVendorShipmentEvents(
    { shipment_id: { $in: shipmentIds } },
    { order: { created_at: "ASC" } }
  )) as any[]
}

export function groupShipmentEvents(rows: any[]): Map<string, any[]> {
  const byShipment = new Map<string, any[]>()
  for (const row of rows) {
    const list = byShipment.get(row.shipment_id) ?? []
    list.push(row)
    byShipment.set(row.shipment_id, list)
  }
  return byShipment
}
