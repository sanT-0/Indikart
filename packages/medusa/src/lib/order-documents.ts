import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

import { documentNumber, normalizeState } from "./invoice-format"
import type { DocKind } from "./invoice-format"

function sellerFromVendor(vendor: any): Seller {
  const addr = vendor.address ?? {}
  const address = [addr.line1, addr.line2, addr.city, addr.state, addr.postal_code, addr.country]
    .filter(Boolean)
    .join(", ")
  return {
    name: String(vendor.company_name ?? vendor.id),
    address: address || "Seller address not configured",
    gstin: String(vendor.gstin ?? ""),
    state: String(addr.state ?? ""),
    iec: String(vendor.iec ?? ""),
    pan: String(vendor.pan ?? ""),
    email: String(vendor.metadata?.login_email ?? ""),
    phone: String(vendor.metadata?.phone ?? ""),
  }
}

export type { DocKind } from "./invoice-format"
export type DocRequest = DocKind | "auto"

export type Seller = {
  name: string
  address: string
  gstin: string
  state: string
  iec: string
  pan: string
  email: string
  phone: string
}

export type DocItem = {
  title: string
  hsn: string
  quantity: number
  unitPrice: number
  lineTotal: number
  gstRate: number
  taxable: number
  tax: number
}

export type OrderDoc = {
  kind: DocKind
  number: string
  date: Date
  orderId: string
  displayId: number
  currency: string
  seller: Seller
  buyer: { name: string; address: string; state: string; country: string; email: string }
  items: DocItem[]
  totals: { taxable: number; tax: number; total: number }
  intraState: boolean
}

// Seller identity comes from env so no real GSTIN/IEC is baked into the repo.
export function sellerFromEnv(): Seller {
  return {
    name: process.env.SELLER_LEGAL_NAME || "Indikartz",
    address: process.env.SELLER_ADDRESS || "Seller address not configured",
    gstin: process.env.SELLER_GSTIN || "",
    state: process.env.SELLER_STATE || "",
    iec: process.env.SELLER_IEC || "",
    pan: process.env.SELLER_PAN || "",
    email: process.env.SELLER_EMAIL || process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
    phone: process.env.SELLER_PHONE || "",
  }
}

const lineTotal = (item: any) =>
  Number(item.total ?? 0) || Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)

export async function loadOrderDocument(
  scope: MedusaContainer,
  orderId: string,
  requested: DocRequest
): Promise<OrderDoc | null> {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "created_at",
      "currency_code",
      "email",
      "total",
      "shipping_address.first_name",
      "shipping_address.last_name",
      "shipping_address.address_1",
      "shipping_address.address_2",
      "shipping_address.city",
      "shipping_address.province",
      "shipping_address.postal_code",
      "shipping_address.country_code",
      "billing_address.first_name",
      "billing_address.last_name",
      "billing_address.address_1",
      "billing_address.address_2",
      "billing_address.city",
      "billing_address.province",
      "billing_address.postal_code",
      "billing_address.country_code",
      "items.title",
      "items.quantity",
      "items.unit_price",
      "items.product_id",
    ],
    filters: { id: orderId },
  })

  const order = (data as any[])[0]
  if (!order) return null

  const address = order.shipping_address ?? order.billing_address ?? {}
  const country = String(address.country_code ?? "").toLowerCase()
  const currency = String(order.currency_code ?? "inr").toLowerCase()
  const kind: DocKind =
    requested === "auto" ? (country === "in" && currency === "inr" ? "gst" : "commercial") : requested

  const extension = scope.resolve("product_extension") as any
  const compliance = new Map<string, { hsn: string; gstRate: number }>()
  const productIds = [...new Set((order.items ?? []).map((i: any) => i.product_id).filter(Boolean))] as string[]
  for (const productId of productIds) {
    const [domestic] = await extension.listProductDomesticCompliances({ product_id: productId })
    const [exported] = await extension.listProductExportCompliances({ product_id: productId })
    compliance.set(String(productId), {
      hsn: String(domestic?.hsn_code ?? exported?.hs_code ?? ""),
      gstRate: Number(domestic?.gst_rate ?? 0),
    })
  }

  const items: DocItem[] = (order.items ?? []).map((item: any) => {
    const gross = lineTotal(item)
    const rate = kind === "gst" ? Number(compliance.get(String(item.product_id))?.gstRate ?? 0) : 0
    const line = Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)
    const taxable = rate > 0 ? Math.round(line / (1 + rate / 100)) : line
    return {
      title: String(item.title ?? "Item"),
      hsn: compliance.get(String(item.product_id))?.hsn ?? "",
      quantity: Number(item.quantity ?? 0),
      unitPrice: Number(item.unit_price ?? 0),
      lineTotal: gross,
      gstRate: rate,
      taxable,
      tax: line - taxable,
    }
  })

  // Shipping/discounts are not line items; fold the difference in so the
  // invoice total matches what the buyer actually paid.
  const itemsTotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const adjustment = Number(order.total ?? itemsTotal) - itemsTotal
  if (adjustment > 0) {
    const rate = kind === "gst" ? 18 : 0
    const taxable = rate > 0 ? Math.round(adjustment / (1 + rate / 100)) : adjustment
    items.push({
      title: "Shipping & handling",
      hsn: "996812",
      quantity: 1,
      unitPrice: adjustment,
      lineTotal: adjustment,
      gstRate: rate,
      taxable,
      tax: adjustment - taxable,
    })
  } else if (adjustment < 0) {
    items.push({
      title: "Discount / adjustment",
      hsn: "",
      quantity: 1,
      unitPrice: adjustment,
      lineTotal: adjustment,
      gstRate: 0,
      taxable: adjustment,
      tax: 0,
    })
  }

  // Seller follows the order's business model: merchant-exporter is sold by
  // Indikartz; marketplace orders are sold by the vendor (single-vendor) and
  // fall back to Indikartz as facilitator for multi-vendor orders.
  let seller = sellerFromEnv()
  const orderExtension = scope.resolve("order_extension") as any
  const [modelRow] = await orderExtension.listOrderBusinessModels({ order_id: order.id })
  if (modelRow?.model === "marketplace" && productIds.length) {
    const { data: products } = await query.graph({
      entity: "product",
      fields: [
        "id",
        "vendor.id",
        "vendor.company_name",
        "vendor.gstin",
        "vendor.pan",
        "vendor.iec",
        "vendor.address",
        "vendor.metadata",
      ],
      filters: { id: { $in: productIds } },
    })
    const vendors = new Map<string, any>()
    for (const product of products as any[]) {
      if (product.vendor?.id) vendors.set(product.vendor.id, product.vendor)
    }
    if (vendors.size === 1) {
      seller = sellerFromVendor([...vendors.values()][0])
    }
  }
  const buyerState = String(address.province ?? "")
  const intraState =
    kind === "gst" &&
    !!seller.state &&
    normalizeState(seller.state) === normalizeState(buyerState)

  return {
    kind,
    number: documentNumber(kind, new Date(order.created_at), Number(order.display_id ?? 0)),
    date: new Date(order.created_at),
    orderId: String(order.id),
    displayId: Number(order.display_id ?? 0),
    currency,
    seller,
    buyer: {
      name: [address.first_name, address.last_name].filter(Boolean).join(" ") || "Customer",
      address: [address.address_1, address.address_2, address.city, address.province, address.postal_code]
        .filter(Boolean)
        .join(", "),
      state: buyerState,
      country: country.toUpperCase(),
      email: String(order.email ?? ""),
    },
    items,
    totals: {
      taxable: items.reduce((sum, item) => sum + item.taxable, 0),
      tax: items.reduce((sum, item) => sum + item.tax, 0),
      total: items.reduce((sum, item) => sum + item.lineTotal, 0),
    },
    intraState,
  }
}
