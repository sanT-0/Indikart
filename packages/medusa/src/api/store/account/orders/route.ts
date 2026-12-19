import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

// Buyer order history (signed-in customers only; guest tracking stays email-gated).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id as string | undefined
  if (!customerId) {
    res.status(401).json({ message: "Sign in as a buyer." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const orderExtension = req.scope.resolve("order_extension") as any
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "currency_code",
      "total",
      "metadata",
      "items.id",
      "items.product_id",
      "items.variant_id",
      "items.product_handle",
      "items.product_title",
      "items.variant_title",
      "items.quantity",
      "items.unit_price",
      "items.total",
    ],
    filters: { customer_id: customerId },
  })

  const orders = (data as any[]).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
  const orderIds = orders.map((o) => o.id)
  const [finances, shipments] = orderIds.length
    ? await Promise.all([
        orderExtension.listOrderFinances({ order_id: { $in: orderIds } }),
        // Phase 8 review eligibility: an order is reviewable once any of its
        // shipments is delivered (the submit route re-checks server-side).
        (req.scope.resolve("vendor") as any).listVendorShipments({
          order_id: { $in: orderIds },
        }),
      ])
    : [[], []]
  const financeByOrder = new Map((finances as any[]).map((f) => [f.order_id, f]))
  const deliveredByOrder = new Set<string>(
    ((shipments as any[]) ?? []).filter((s) => s.status === "delivered").map((s) => s.order_id)
  )

  res.json({
    orders: orders.map((o) => {
      const finance = financeByOrder.get(o.id) ?? null
      return {
        id: o.id,
        display_id: o.display_id,
        status: o.status,
        created_at: o.created_at,
        currency_code: o.currency_code,
        total: o.total,
        destination_country_code: finance?.snapshot?.destination_country_code ?? null,
        display_currency_code: finance?.display_currency_code ?? o.currency_code,
        fx_rate_to_inr: finance?.exchange_rate ?? null,
        reviewable: deliveredByOrder.has(o.id) && !["canceled"].includes(String(o.status)),
        items: (o.items ?? []).map((item: any) => ({
          id: item.id,
          title: item.product_title ?? item.title ?? "Item",
          handle: item.product_handle ?? null,
          product_id: item.product_id,
          variant_id: item.variant_id ?? null,
          variant_title: item.variant_title ?? null,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total: lineTotal(item),
        })),
      }
    }),
  })
}
