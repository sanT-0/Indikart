import { getCatalog } from './live-products'
import type { Product } from './products'

const host = process.env.MEILISEARCH_HOST?.replace(/\/$/, '')
const key = process.env.MEILISEARCH_API_KEY

/**
 * Meilisearch decides which products match; hydration reuses the normal
 * catalog fetch so cards render exactly like every other page. Returns null
 * when search isn't configured or unreachable — callers fall back to the
 * in-memory filter.
 */
export async function searchWithMeili(
  query: string,
  category?: string
): Promise<Product[] | null> {
  if (!host || !key) return null

  try {
    const body: Record<string, unknown> = { q: query, limit: 50 }
    if (category) body.filter = `category = "${category.replace(/"/g, '\\"')}"`
    const res = await fetch(`${host}/indexes/products/search`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const json = (await res.json()) as { hits: { handle: string }[] }
    const handles = new Set(json.hits.map((hit) => hit.handle))
    const catalog = await getCatalog()
    return catalog.filter((product) => handles.has(product.handle))
  } catch {
    return null
  }
}
