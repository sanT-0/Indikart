import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadCart } from "../../../../lib/checkout-cart"
import { publicEstimate, resolveBuyerType, resolveCheckoutEstimate } from "../../../../lib/checkout-estimate"

// Cart/PDP landed-cost estimate: resolves tier > wholesale > retail per line,
// validates destination/MOQ/stock, and returns shipping + handling + duty + tax
// in INR and the selected display currency. Never mutates the cart or creates orders.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as Record<string, any>
  const cartId = typeof body.cart_id === "string" ? body.cart_id : ""
  const countryCode = String(body.country_code ?? body.countryCode ?? "IN").trim().toUpperCase()
  const currencyCode = typeof body.currency === "string" ? body.currency : typeof body.currency_code === "string" ? body.currency_code : null

  if (!/^[A-Z]{2}$/.test(countryCode)) {
    res.status(400).json({ message: "Country must be a 2-letter code." })
    return
  }

  let items: { product_id: string; variant_id?: string | null; quantity: number }[] = []
  let customerId: string | null = (req as any).auth_context?.actor_id ?? null

  if (cartId) {
    const cart = await loadCart(req.scope, cartId)
    if (!cart) {
      res.status(404).json({ message: "Cart not found." })
      return
    }
    customerId = customerId ?? cart.customer_id ?? null
    items = cart.items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    }))
  } else if (Array.isArray(body.items)) {
    items = body.items
      .filter((i: any) => i && typeof i.product_id === "string" && Number(i.quantity) > 0)
      .map((i: any) => ({
        product_id: String(i.product_id),
        variant_id: i.variant_id ? String(i.variant_id) : null,
        quantity: Math.floor(Number(i.quantity)),
      }))
  } else {
    res.status(400).json({ message: "Provide a cart_id or items." })
    return
  }

  const buyerType = await resolveBuyerType(req.scope, customerId)
  const estimate = await resolveCheckoutEstimate(req.scope, {
    items,
    countryCode,
    currencyCode,
    buyerType,
  })
  res.json({ estimate: publicEstimate(estimate) })
}
