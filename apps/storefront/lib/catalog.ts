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
}

/**
 * Fetches the live catalog. Returns null when the backend isn't configured or
 * unreachable, so pages can fall back to the bundled sample catalog.
 */
export async function fetchCatalog(): Promise<ApiCatalogProduct[] | null> {
  const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!base || !key) return null

  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/store/catalog`, {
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
