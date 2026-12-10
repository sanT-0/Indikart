const MEDUSA_BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"

export interface MedusaProduct {
  id: string
  title: string
  handle: string
  description: string
  subtitle?: string
  is_exportable: boolean
  is_domestic: boolean
  hs_code: string
  origin_country: string
  manufacturer?: string
  certifications?: string[]
  export_compliance?: {
    requires_license: boolean
    license_type?: string
    license_number?: string
    restricted_countries?: string[]
  }
  domestic_compliance?: {
    gst_rate: number
    hsn_code: string
    is_exempt: boolean
  }
  shipping_profile: string
  vendor_id: string
  vendor?: {
    id: string
    company_name: string
  }
  category?: {
    id: string
    name: string
  }
  images: { id: string; url: string }[]
  variants: MedusaProductVariant[]
  metadata: Record<string, any>
  created_at: string
  updated_at: string
}

export interface MedusaProductVariant {
  id: string
  title: string
  sku: string
  barcode?: string
  inventory_quantity: number
  manage_inventory: boolean
  allow_backorder: boolean
  weight: number
  dimensions?: { l: number; w: number; h: number }
  prices: MedusaPrice[]
  export_price_adjustment?: number
  domestic_price_adjustment?: number
}

export interface MedusaPrice {
  amount: number
  currency_code: string
  min_quantity?: number
  max_quantity?: number
}

export interface MedusaCategory {
  id: string
  name: string
  handle: string
  parent_category_id?: string
  category_children?: MedusaCategory[]
}

export interface MedusaVendor {
  id: string
  company_name: string
  gstin: string
  pan: string
  address: any
  capabilities: {
    export_ready: boolean
    domestic_ready: boolean
    cod_supported: boolean
    max_order_weight_kg: number
  }
}

async function fetchMedusa<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${MEDUSA_BACKEND_URL}/store${endpoint}`
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      ...options?.headers,
    },
    cache: "no-store",
    ...options,
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Medusa API error: ${response.status} ${error}`)
  }

  return response.json()
}

export async function getProducts(params?: {
  category?: string
  vendor?: string
  is_exportable?: boolean
  is_domestic?: boolean
  limit?: number
  offset?: number
}): Promise<{ products: MedusaProduct[]; count: number }> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set("category", params.category)
  if (params?.vendor) searchParams.set("vendor", params.vendor)
  if (params?.is_exportable !== undefined) searchParams.set("is_exportable", String(params.is_exportable))
  if (params?.is_domestic !== undefined) searchParams.set("is_domestic", String(params.is_domestic))
  if (params?.limit) searchParams.set("limit", String(params.limit))
  if (params?.offset) searchParams.set("offset", String(params.offset))

  const query = searchParams.toString()
  return fetchMedusa<{ products: MedusaProduct[]; count: number }>(`/products${query ? `?${query}` : ""}`)
}

export async function getProduct(handle: string): Promise<MedusaProduct | null> {
  try {
    return await fetchMedusa<{ product: MedusaProduct }>(`/products/${handle}`)
  } catch (e) {
    if (e instanceof Error && e.message.includes("404")) return null
    throw e
  }
}

export async function getCategories(): Promise<MedusaCategory[]> {
  const data = await fetchMedusa<{ product_categories: MedusaCategory[] }>("/product-categories")
  return data.product_categories
}

export async function getVendors(): Promise<MedusaVendor[]> {
  const data = await fetchMedusa<{ vendors: MedusaVendor[] }>("/vendors")
  return data.vendors
}

export function getVariantPrice(variant: MedusaProductVariant, currency: string = "INR"): number {
  const price = variant.prices.find((p) => p.currency_code === currency)
  return price?.amount ?? 0
}

export function formatPrice(amount: number, currency: string = "INR"): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(amount / 100)
}
