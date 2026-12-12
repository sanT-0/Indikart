import Link from 'next/link'
import type { Metadata } from 'next'
import { ProductCard } from '@/components/product-card'
import { categories, filterProducts } from '@/lib/products'
import { getCatalog } from '@/lib/live-products'
import { searchWithMeili } from '@/lib/search'

export const metadata: Metadata = {
  title: 'All products',
  description: 'Shop authentic Indian handicrafts, textiles, spices, Ayurveda and homeware.',
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>
}) {
  const { category: active, q } = await searchParams
  const query = q?.trim()
  // Text search goes through Meilisearch when it's configured; the in-memory
  // filter covers everything else (category chips, no query, Meili down).
  const list =
    (query ? await searchWithMeili(query, active) : null) ??
    filterProducts(await getCatalog(), { category: active, q: query })
  const heading = active ?? (query ? `Results for “${query}”` : 'All products')

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight">{heading}</h1>
      <p className="mt-2 text-muted-foreground">
        {list.length} {list.length === 1 ? 'product' : 'products'}
        {active ? ` in ${active}` : query ? ' found' : ' from verified Indian makers'}
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <FilterChip label="All" href="/products" active={!active} />
        {categories.map((c) => (
          <FilterChip
            key={c}
            label={c}
            href={`/products?category=${encodeURIComponent(c)}`}
            active={active === c}
          />
        ))}
      </div>

      {list.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">No products found.</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.handle} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}

function FilterChip({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-border text-muted-foreground hover:border-brand-300 hover:text-foreground'
      }`}
    >
      {label}
    </Link>
  )
}
