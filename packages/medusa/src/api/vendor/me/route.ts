import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { shippedQtyByLine } from "../../../lib/shipment-rules"
import { groupShipmentEvents, listShipmentEvents } from "../../../lib/shipment-events"

// query.graph on orders returns unit_price/quantity but not line totals.
const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

// Everything the vendor portal MVP renders, scoped to the signed-in vendor.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any
  const payoutService = req.scope.resolve("payout") as any
  const orderExtension = req.scope.resolve("order_extension") as any
  const catalog = req.scope.resolve("catalog_extension") as any

  const vendor = await vendorService.retrieveVendor(vendorId)
  const bank = vendor.bank_account ?? {}
  const accountNumber = String(bank.account_number ?? "")

  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "status",
      "thumbnail",
      "metadata",
      "variants.prices.amount",
      "variants.prices.currency_code",
    ],
    filters: { vendor: { id: vendorId } },
  })
  const productIds = products.map((p: any) => p.id)
  const productDocs: any[] = productIds.length
    ? await catalog.listProductDocuments({ product_id: { $in: productIds } })
    : []
  const docsByProduct = new Map<string, any[]>()
  for (const doc of productDocs) {
    const list = docsByProduct.get(doc.product_id) ?? []
    list.push(doc)
    docsByProduct.set(doc.product_id, list)
  }

  const { data: orders } = productIds.length
    ? await query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "status",
          "created_at",
          "currency_code",
          "items.id",
          "items.product_id",
          "items.title",
          "items.quantity",
          "items.unit_price",
          "items.total",
        ],
        filters: { items: { product_id: productIds } },
      })
    : { data: [] as any[] }

  const shipments = (await vendorService.listVendorShipments(
    { vendor_id: vendorId },
    { order: { created_at: "ASC" } }
  )) as any[]
  const shipmentIds = shipments.map((s) => s.id)
  const shipmentItems: any[] = shipmentIds.length
    ? await vendorService.listVendorShipmentItems({ shipment_id: { $in: shipmentIds } })
    : []
  const itemsByShipment = new Map<string, any[]>()
  for (const row of shipmentItems) {
    const rows = itemsByShipment.get(row.shipment_id) ?? []
    rows.push(row)
    itemsByShipment.set(row.shipment_id, rows)
  }
  const eventsByShipment = groupShipmentEvents(
    await listShipmentEvents(vendorService, shipmentIds)
  )
  const shipmentExceptions: any[] = shipmentIds.length
    ? await orderExtension.listShipmentExceptions({ shipment_id: { $in: shipmentIds } })
    : []
  const exceptionsByShipment = new Map<string, any[]>()
  for (const row of shipmentExceptions) {
    const rows = exceptionsByShipment.get(row.shipment_id) ?? []
    rows.push(row)
    exceptionsByShipment.set(row.shipment_id, rows)
  }
  const shipmentsByOrder = new Map<string, any[]>()
  for (const shipment of shipments) {
    const rows = shipmentsByOrder.get(shipment.order_id) ?? []
    rows.push(shipment)
    shipmentsByOrder.set(shipment.order_id, rows)
  }
  const acceptances = (await vendorService.listVendorOrderAcceptances({ vendor_id: vendorId })) as any[]
  const acceptanceByOrder = new Map<string, any>(
    acceptances.map((a) => [a.order_id, a])
  )
  const orderIds = (orders as any[]).map((o: any) => o.id)
  const modelByOrder = new Map<string, string>()
  if (orderIds.length) {
    const [models, finances] = await Promise.all([
      orderExtension.listOrderBusinessModels({ order_id: { $in: orderIds } }),
      orderExtension.listOrderFinances({ order_id: { $in: orderIds } }),
    ])
    for (const row of models as any[]) modelByOrder.set(row.order_id, row.model)
    for (const row of finances as any[]) {
      if (!modelByOrder.has(row.order_id) && row.business_model) modelByOrder.set(row.order_id, row.business_model)
    }
  }

  const vendorOrders = (orders as any[])
    // Merchant-exporter orders are fulfilled by Indikartz, not the vendor portal.
    .filter((order) => modelByOrder.get(order.id) !== "merchant_exporter")
    .map((order) => {
      // Never show another vendor's line items.
      const items = (order.items ?? []).filter((item: any) =>
        productIds.includes(item.product_id)
      )
      const orderShipments = shipmentsByOrder.get(order.id) ?? []
      const shipped = shippedQtyByLine(items, orderShipments, itemsByShipment)
      const titleByLine = new Map(items.map((item: any) => [item.id, item.title]))
      const acceptance = acceptanceByOrder.get(order.id)
      return {
        id: order.id,
        display_id: order.display_id,
        status: order.status,
        created_at: order.created_at,
        currency_code: order.currency_code,
        business_model: modelByOrder.get(order.id) ?? "marketplace",
        acceptance: acceptance
          ? {
              status: acceptance.status,
              accepted_at: acceptance.accepted_at,
              rejected_reason: acceptance.rejected_reason,
            }
          : null,
        items: items.map((item: any) => ({
          id: item.id,
          title: item.title,
          quantity: item.quantity,
          total: lineTotal(item),
          remaining_quantity: Math.max(0, Number(item.quantity ?? 0) - (shipped.get(item.id) ?? 0)),
        })),
        total: items.reduce((sum: number, item: any) => sum + lineTotal(item), 0),
        shipments: orderShipments.map((shipment) => {
          const rows = itemsByShipment.get(shipment.id) ?? []
          // Legacy single-shipment rows have no item rows and cover all items.
          const covered = rows.length
            ? rows.map((row) => ({
                order_line_item_id: row.order_line_item_id,
                title: titleByLine.get(row.order_line_item_id) ?? row.order_line_item_id,
                quantity: row.quantity,
              }))
            : items.map((item: any) => ({
                order_line_item_id: item.id,
                title: item.title,
                quantity: item.quantity,
              }))
          return {
            id: shipment.id,
            carrier: shipment.carrier,
            tracking_number: shipment.tracking_number,
            tracking_url: shipment.tracking_url,
            status: shipment.status,
            responsibility: shipment.responsibility ?? "vendor_managed",
            shipped_at: shipment.shipped_at,
            delivered_at: shipment.delivered_at,
            items: covered,
            events: (eventsByShipment.get(shipment.id) ?? []).map((event) => ({
              id: event.id,
              status: event.status,
              location: event.location,
              note: event.note,
              source: event.source,
              created_at: event.created_at,
            })),
            exceptions: (exceptionsByShipment.get(shipment.id) ?? [])
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .map((row) => ({
                id: row.id,
                kind: row.kind,
                status: row.status,
                note: row.note,
                resolution: row.resolution ?? null,
                created_at: row.created_at,
                resolved_at: row.resolved_at ?? null,
              })),
          }
        }),
      }
    })
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  const payouts = await payoutService.listVendorPayouts(
    { vendor_id: vendorId },
    { take: 50, order: { created_at: "DESC" } }
  )

  res.json({
    vendor: {
      id: vendor.id,
      company_name: vendor.company_name,
      kyc_status: vendor.kyc_status,
      commission_rate: vendor.commission_rate,
      payout_schedule: vendor.payout_schedule,
      fulfillment_type: vendor.fulfillment_type,
      gstin: vendor.gstin,
      pan: vendor.pan,
      iec: vendor.iec,
      address: vendor.address,
      shipping_origin: vendor.shipping_origin,
      capabilities: vendor.capabilities,
      ratings: vendor.ratings,
      login_email: vendor.metadata?.login_email ?? null,
      bank: vendor.bank_account
        ? {
            account_holder_name: bank.account_holder_name,
            account_last4: accountNumber.slice(-4),
            ifsc_code: bank.ifsc_code,
            bank_name: bank.bank_name,
          }
        : null,
    },
    products: products.map((p: any) => {
      const prices = (p.variants?.[0]?.prices ?? []).map((price: any) => ({
        currency: price.currency_code,
        amount:
          typeof price.amount === "number" ? price.amount : Number(price.raw_amount?.value ?? 0),
      }))
      return {
        id: p.id,
        title: p.title,
        handle: p.handle,
        status: p.status,
        thumbnail: p.thumbnail,
        moderation_note: p.metadata?.moderation_note ?? null,
        price_inr: prices.find((price: any) => price.currency === "inr")?.amount ?? 0,
        price_usd: prices.find((price: any) => price.currency === "usd")?.amount ?? 0,
        documents: (docsByProduct.get(p.id) ?? [])
          .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .map((doc: any) => ({
            id: doc.id,
            kind: doc.kind,
            file_name: doc.file_name,
            mime_type: doc.mime_type,
            size_bytes: doc.size_bytes,
            created_at: doc.created_at,
          })),
      }
    }),
    orders: vendorOrders,
    payouts,
  })
}
