import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateCartWorkflow, updateLineItemInCartWorkflow } from "@medusajs/medusa/core-flows"
import { cleanText } from "../../../../lib/account-rules"
import { loadCart } from "../../../../lib/checkout-cart"
import { publicEstimate, resolveBuyerType, resolveCheckoutEstimate } from "../../../../lib/checkout-estimate"
import { ensureDestinationShipping } from "../../../../lib/destination-shipping"

// Validates the cart for a destination, reprices each line from approved rules,
// ensures the destination shipping option matches the landed estimate, and
// snapshots the checkout context on cart.metadata (copied to order.metadata).
// Blocked destinations/products stop here: no order, payment or cart price changes.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as Record<string, any>
  const cartId = typeof body.cart_id === "string" ? body.cart_id : ""
  const countryCode = String(body.country_code ?? body.countryCode ?? "IN").trim().toUpperCase()
  const postalCode = cleanText(body.postal_code ?? body.postalCode, 32)
  const currencyCode = typeof body.currency === "string" ? body.currency : null

  if (!cartId) {
    res.status(400).json({ message: "cart_id is required." })
    return
  }
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    res.status(400).json({ message: "Country must be a 2-letter code." })
    return
  }

  const cart = await loadCart(req.scope, cartId)
  if (!cart) {
    res.status(404).json({ message: "Cart not found." })
    return
  }
  if (!cart.items.length) {
    res.status(409).json({ blocked: true, message: "Your cart is empty." })
    return
  }

  const customerId = (req as any).auth_context?.actor_id ?? cart.customer_id ?? null
  const buyerType = await resolveBuyerType(req.scope, customerId)
  const estimate = await resolveCheckoutEstimate(req.scope, {
    items: cart.items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    })),
    countryCode,
    currencyCode,
    buyerType,
  })

  if (estimate.blocked) {
    res.status(409).json({
      blocked: true,
      message: estimate.message || "Checkout is blocked for this destination.",
      estimate: publicEstimate(estimate),
    })
    return
  }

  // Push resolved tier/wholesale prices onto the cart lines.
  for (let i = 0; i < cart.items.length; i++) {
    const item = cart.items[i]
    const line = estimate.lines[i]
    if (!line || line.action !== "checkout") continue
    if (Math.round(Number(item.unit_price)) === Math.round(line.unit_price)) continue
    await updateLineItemInCartWorkflow(req.scope).run({
      input: {
        cart_id: cart.id,
        item_id: item.id,
        update: { unit_price: line.unit_price },
      },
    })
  }

  // Makes the Medusa flat shipping option equal the landed estimate (fees in INR).
  const shippingOption = await ensureDestinationShipping(req.scope, {
    countryCode,
    countryName: estimate.destination?.name ?? countryCode,
    landedFeesInr: estimate.internal.landed_fees_inr,
  })

  const snapshot = {
    country_code: countryCode,
    postal_code: postalCode,
    display_currency: estimate.fx.quote.toLowerCase(),
    charge_currency: "inr",
    fx: estimate.fx,
    destination: estimate.destination,
    shipping: estimate.shipping,
    breakdown: estimate.breakdown,
    lines: estimate.lines.map((line) => ({
      product_id: line.product_id,
      variant_id: line.variant_id,
      handle: line.handle,
      title: line.title,
      quantity: line.quantity,
      retail_price: line.retail_price,
      unit_price: line.unit_price,
      line_total: line.line_total,
      display_unit_price: line.display_unit_price,
      display_line_total: line.display_line_total,
      price_source: line.price_source,
      price_rule_id: line.price_rule_id,
      unit_code: line.unit_code,
      unit_label: line.unit_label,
      hs_code: line.hs_code,
      gst_rate: line.gst_rate,
      country_of_origin: line.country_of_origin,
      weight_grams: line.weight_grams,
      packaging_type: line.packaging_type,
    })),
    business_model: "marketplace",
    prepared_at: new Date().toISOString(),
  }

  await updateCartWorkflow(req.scope).run({
    input: {
      id: cart.id,
      metadata: { ...(cart.metadata ?? {}), indikartz_checkout: snapshot },
      // Associate a guest-created bag with the signed-in buyer so the order
      // lands in their account history.
      ...(customerId && !cart.customer_id ? { customer_id: customerId } : {}),
    },
  })

  res.json({
    ok: true,
    estimate: publicEstimate(estimate),
    shipping_option: shippingOption,
  })
}
