// Raw shape returned by the backend `/store/catalog` route.
export type ApiCatalogProduct = {
  id: string
  handle: string
  title: string
  description: string | null
  thumbnail: string | null
  metadata: Record<string, any> | null
  variant_id: string | null
  prices: { currency: string; amount: number }[]
  vendor: { id: string; company_name: string; origin?: unknown } | null
  export_compliance: { is_exportable: boolean; hs_code: string; origin_country: string } | null
  domestic_compliance: { is_domestic: boolean; hsn_code: string; gst_rate: number } | null
  categories?: string[]
  extension?: {
    unit_code: string
    moq: number
    max_qty_per_order: number | null
    packaging_type: string | null
    rfq_only: boolean
    rfq_required_above: number | null
    negotiated_pricing_allowed: boolean
  } | null
  availability?: {
    country_code: string
    is_available: boolean
    restriction_reason: string | null
    lead_days: number | null
  }[]
  tier_prices?: {
    id: string
    kind: string
    buyer_type: string
    min_qty: number
    max_qty: number | null
    unit_price: number
    currency_code: string
    valid_from: string | null
    valid_until: string | null
  }[]
}

export type StoreCatalogue = {
  countries: {
    code: string
    name: string
    currency_code: string
    is_export_destination: boolean
    min_days: number | null
    max_days: number | null
    duty_display_text: string | null
  }[]
  currencies: { code: string; name: string; symbol: string; rate_to_inr: number }[]
  units: { code: string; name: string; symbol: string | null }[]
  categories: { id: string; name: string; slug: string }[]
}

/**
 * Fetches the live catalog. Returns null when the backend isn't configured or
 * unreachable, so pages can fall back to the bundled sample catalog.
 */
export async function fetchCatalog(country?: string | null): Promise<ApiCatalogProduct[] | null> {
  const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!base || !key) return null

  try {
    const query = country ? `?country=${encodeURIComponent(country)}` : ''
    const res = await fetch(`${base.replace(/\/$/, '')}/store/catalog${query}`, {
      headers: { 'x-publishable-api-key': key },
      next: { revalidate: 60 },
    })
    if (!res.ok) {
      console.warn(`[catalog] backend returned ${res.status}; using sample catalog`)
      return null
    }
    const json = await res.json()
    return Array.isArray(json.products) ? json.products : null
  } catch (error: any) {
    console.warn(`[catalog] ${error.message}; using sample catalog`)
    return null
  }
}


export async function fetchStoreCatalogue(): Promise<StoreCatalogue | null> {
  const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!base || !key) return null
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/store/catalogue`, {
      headers: { 'x-publishable-api-key': key },
      next: { revalidate: 300 },
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}
