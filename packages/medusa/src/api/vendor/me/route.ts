import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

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

  const shipments = await vendorService.listVendorShipments({ vendor_id: vendorId })
  const shipmentByOrder = new Map<string, any>(
    (shipments as any[]).map((s) => [s.order_id, s])
  )

  const vendorOrders = (orders as any[])
    .map((order) => {
      // Never show another vendor's line items.
      const items = (order.items ?? []).filter((item: any) =>
        productIds.includes(item.product_id)
      )
      const shipment = shipmentByOrder.get(order.id)
      return {
        id: order.id,
        display_id: order.display_id,
        status: order.status,
        created_at: order.created_at,
        currency_code: order.currency_code,
        items: items.map((item: any) => ({
          title: item.title,
          quantity: item.quantity,
          total: lineTotal(item),
        })),
        total: items.reduce((sum: number, item: any) => sum + lineTotal(item), 0),
        shipment: shipment
          ? {
              carrier: shipment.carrier,
              tracking_number: shipment.tracking_number,
              tracking_url: shipment.tracking_url,
              status: shipment.status,
              shipped_at: shipment.shipped_at,
              delivered_at: shipment.delivered_at,
            }
          : null,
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
      }
    }),
    orders: vendorOrders,
    payouts,
  })
}
