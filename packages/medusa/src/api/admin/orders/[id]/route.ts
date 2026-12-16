import { ADMIN_ROLES, requireAdminRole } from "../../../../lib/admin"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

// Admin order detail with Phase 3 snapshots (finance/FX, line extensions, status history).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const vendorService = req.scope.resolve("vendor") as any
  const orderExtension = req.scope.resolve("order_extension") as any
  const orderId = req.params.id

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "currency_code",
      "total",
      "item_total",
      "shipping_total",
      "tax_total",
      "email",
      "customer_id",
      "metadata",
      "shipping_address.first_name",
      "shipping_address.last_name",
      "shipping_address.address_1",
      "shipping_address.city",
      "shipping_address.province",
      "shipping_address.postal_code",
      "shipping_address.country_code",
      "items.id",
      "items.title",
      "items.product_title",
      "items.product_id",
      "items.variant_id",
      "items.quantity",
      "items.unit_price",
      "items.total",
    ],
    filters: { id: orderId },
  })
  const order = (data as any[])[0]
  if (!order) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const [finances, lineExtensions, history, shipments] = await Promise.all([
    orderExtension.listOrderFinances({ order_id: order.id }),
    orderExtension.listOrderLineExtensions({ order_id: order.id }),
    orderExtension.listOrderStatusHistories({ order_id: order.id }),
    vendorService.listVendorShipments({ order_id: order.id }),
  ])

  const { data: vendors } = await query.graph({ entity: "vendor", fields: ["id", "company_name"] })
  const vendorName = new Map((vendors as any[]).map((v) => [v.id, v.company_name]))
  const finance = (finances as any[])[0] ?? null
  const num = (v: unknown) =>
    typeof v === "number"
      ? v
      : v && typeof v === "object" && "value" in (v as any)
        ? Number((v as any).value)
        : Number(v ?? 0)
  const lineExtByItem = new Map((lineExtensions as any[]).map((row) => [row.order_line_item_id, row]))

  res.json({
    order: {
      id: order.id,
      display_id: order.display_id,
      status: order.status,
      created_at: order.created_at,
      currency_code: order.currency_code,
      total: order.total,
      item_total: order.item_total,
      shipping_total: order.shipping_total,
      tax_total: order.tax_total,
      email: order.email,
      shipping_address: order.shipping_address ?? null,
      items: (order.items ?? []).map((item: any) => ({
        id: item.id,
        title: item.title ?? item.product_title,
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: lineTotal(item),
        line_extension: lineExtByItem.get(item.id) ?? null,
      })),
      shipments: (shipments as any[]).map((s) => ({
        vendor_name: vendorName.get(s.vendor_id) ?? "Unknown vendor",
        carrier: s.carrier,
        tracking_number: s.tracking_number,
        tracking_url: s.tracking_url,
        status: s.status,
        shipped_at: s.shipped_at,
      })),
    },
    finance: finance
      ? {
          charge_currency: finance.currency_code,
          display_currency: finance.display_currency_code,
          exchange_rate: finance.exchange_rate,
          rate_source: finance.rate_source,
          destination_country_code: finance.snapshot?.destination_country_code ?? null,
          business_model: finance.business_model,
          seller_type: finance.seller_type,
          settlement_responsibility: finance.settlement_responsibility,
          breakdown: {
            product_total: num(finance.product_total),
            shipping_total: num(finance.shipping_total),
            handling_total: num(finance.handling_total),
            tax_total: num(finance.tax_total),
            duty_estimate: num(finance.duty_estimate),
            grand_total: num(finance.grand_total),
          },
          display_totals: finance.snapshot?.display_totals ?? null,
          snapshot: finance.snapshot ?? null,
        }
      : null,
    line_extensions: lineExtensions,
    status_history: (history as any[]).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    ),
  })
}
