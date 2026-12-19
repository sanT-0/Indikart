import type { MetadataRoute } from 'next'
import { getCatalog } from '@/lib/live-products'

const base = process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getCatalog()
  return [
    { url: base, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/products`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/cart`, changeFrequency: 'weekly', priority: 0.3 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/how-it-works`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/export-shipping`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/faq`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/returns`, changeFrequency: 'yearly', priority: 0.4 },
    ...products.map((p) => ({
      url: `${base}/products/${p.handle}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
