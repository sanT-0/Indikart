import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export type LoadedCart = {
  id: string
  currency_code: string
  email: string | null
  customer_id: string | null
  region_id: string | null
  item_total: number
  shipping_total: number
  tax_total: number
  total: number
  metadata: Record<string, any> | null
  items: {
    id: string
    product_id: string
    variant_id: string | null
    quantity: number
    unit_price: number
    product_handle: string | null
    product_title: string | null
    variant_title: string | null
    metadata: Record<string, any> | null
  }[]
}

export async function loadCart(scope: any, cartId: string): Promise<LoadedCart | null> {
  if (!cartId) return null
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: [
      "id",
      "currency_code",
      "email",
      "customer_id",
      "region_id",
      "item_total",
      "shipping_total",
      "tax_total",
      "total",
      "metadata",
      "items.id",
      "items.product_id",
      "items.variant_id",
      "items.quantity",
      "items.unit_price",
      "items.product_handle",
      "items.product_title",
      "items.variant_title",
      "items.metadata",
    ],
    filters: { id: cartId },
  })
  const cart = (data as any[])[0]
  if (!cart) return null
  return {
    ...cart,
    items: (cart.items ?? []).map((item: any) => ({
      ...item,
      quantity: Number(item.quantity) || 0,
      unit_price: Number(item.unit_price) || 0,
    })),
  }
}
