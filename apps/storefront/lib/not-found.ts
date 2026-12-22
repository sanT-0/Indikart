import type { Product } from './products'

/** Pick one product per category first (so the 404 grid feels varied), then fill. */
export function pickFeaturedProducts(products: Product[], limit = 4): Product[] {
  const seen = new Set<string>()
  const picked: Product[] = []
  for (const product of products) {
    if (picked.length >= limit) break
    if (seen.has(product.category)) continue
    seen.add(product.category)
    picked.push(product)
  }
  for (const product of products) {
    if (picked.length >= limit) break
    if (!picked.includes(product)) picked.push(product)
  }
  return picked
}

/** Track rapid pokes: the fourth within 2.4s makes the troll dizzy and resets the streak. */
export function registerPoke(
  pokes: number[],
  now: number,
  windowMs = 2400,
  dizzyAt = 4
): { reaction: 'wow' | 'dizzy'; recent: number[] } {
  const recent = [...pokes, now].filter((stamp) => now - stamp < windowMs)
  if (recent.length >= dizzyAt) return { reaction: 'dizzy', recent: [] }
  return { reaction: 'wow', recent }
}

/** Case-insensitive match over title, category, vendor and origin; empty query returns nothing. */
export function filterProductSuggestions(products: Product[], query: string, limit = 5): Product[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return products
    .filter((product) =>
      [product.title, product.category, product.vendor, product.origin].some((field) =>
        field.toLowerCase().includes(q)
      )
    )
    .slice(0, limit)
}
