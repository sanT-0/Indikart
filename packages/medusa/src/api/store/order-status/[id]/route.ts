import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// query.graph on orders returns unit_price/quantity but not line totals.
const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

// Guest order lookup: order id + the email used at checkout. Anything that
// doesn't match returns 404 so the route doesn't leak which orders exist.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const orderId = req.params.id
  const email = String(req.query.email ?? "").trim().toLowerCase()
  if (!email || !email.includes("@")) {
    res.status(400).json({ message: "Email is required." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: orders } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "currency_code",
      "total",
      "email",
      "items.id",
      "items.title",
      "items.quantity",
      "items.unit_price",
      "items.product_id",
    ],
    filters: { id: orderId },
  })

  const order = (orders as any[])[0]
  if (!order || String(order.email ?? "").trim().toLowerCase() !== email) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  // Per-vendor shipment progress, so multi-vendor orders read correctly.
  const vendorService = req.scope.resolve("vendor") as any
  const shipments = await vendorService.listVendorShipments({ order_id: order.id })
  const { data: vendors } = await query.graph({
    entity: "vendor",
    fields: ["id", "company_name"],
  })
  const vendorName = new Map((vendors as any[]).map((v) => [v.id, v.company_name]))

  // Phase 3 snapshot: destination, charge/display currency, FX and landed breakdown.
  const orderExtension = req.scope.resolve("order_extension") as any
  const [finance] = await orderExtension.listOrderFinances({ order_id: order.id })
  const num = (v: unknown) =>
    typeof v === "number" ? v : v && typeof v === "object" && "value" in (v as any) ? Number((v as any).value) : Number(v ?? 0)

  res.json({
    order: {
      id: order.id,
      display_id: order.display_id,
      status: order.status,
      created_at: order.created_at,
      currency_code: order.currency_code,
      total: order.total,
      items: (order.items ?? []).map((item: any) => ({
        title: item.title,
        quantity: item.quantity,
        total: lineTotal(item),
      })),
      shipments: shipments.map((s: any) => ({
        vendor_name: vendorName.get(s.vendor_id) ?? "Seller",
        carrier: s.carrier,
        tracking_number: s.tracking_number,
        tracking_url: s.tracking_url,
        status: s.status,
      })),
      finance: finance
        ? {
            charge_currency: finance.currency_code,
            display_currency: finance.display_currency_code,
            exchange_rate: finance.exchange_rate,
            rate_source: finance.rate_source,
            destination_country_code: finance.snapshot?.destination_country_code ?? null,
            breakdown: {
              product_total: num(finance.product_total),
              shipping_total: num(finance.shipping_total),
              handling_total: num(finance.handling_total),
              tax_total: num(finance.tax_total),
              duty_estimate: num(finance.duty_estimate),
              grand_total: num(finance.grand_total),
            },
            display_totals: finance.snapshot?.display_totals ?? null,
          }
        : null,
    },
  })
}
