'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpDown, Globe, RotateCcw } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { categories as defaultCategories, type Product } from '@/lib/products'

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'rating'

export function CatalogBrowser({
  items,
  activeCategory,
  categories = defaultCategories,
  query,
}: {
  items: Product[]
  activeCategory?: string
  categories?: readonly string[]
  query?: string
}) {
  const { t } = useStorefrontPreferences()
  const [sort, setSort] = useState<SortKey>('featured')
  const [exportOnly, setExportOnly] = useState(false)

  const displayed = useMemo(() => {
    const filtered = exportOnly ? items.filter((p) => p.exportable) : items
    const copy = [...filtered]
    if (sort === 'price-asc') copy.sort((a, b) => a.priceInr - b.priceInr)
    else if (sort === 'price-desc') copy.sort((a, b) => b.priceInr - a.priceInr)
    else if (sort === 'rating') copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    return copy
  }, [items, sort, exportOnly])

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip label="All" href="/products" active={!activeCategory} />
          {categories.map((c) => (
            <FilterChip
              key={c}
              label={t(`cats.${c}`) === `cats.${c}` ? c : t(`cats.${c}`)}
              href={`/products?category=${encodeURIComponent(c)}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
              active={activeCategory === c}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setExportOnly((v) => !v)}
            aria-pressed={exportOnly}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors ${
              exportOnly
                ? 'border-saffron-400 bg-saffron-400 text-obsidian-950'
                : 'border-border bg-card text-muted-foreground hover:border-saffron-400/50 hover:text-foreground'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden />
            <span>{t('card.exportReady')}</span>
          </button>

          <label className="relative inline-flex items-center">
            <span className="sr-only">Sort products</span>
            <ArrowUpDown
              className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-saffron-400"
              aria-hidden
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-10 rounded-full border border-border bg-card pl-9 pr-4 text-xs font-semibold text-foreground"
            >
              <option value="featured">{t('products.sortFeatured')}</option>
              <option value="price-asc">{t('products.sortPriceAsc')}</option>
              <option value="price-desc">{t('products.sortPriceDesc')}</option>
              <option value="rating">{t('products.sortRating')}</option>
            </select>
          </label>
        </div>
      </div>

      {displayed.length === 0 ? (
        <div className="mt-16 flex flex-col items-center rounded-3xl border border-border bg-card px-6 py-16 text-center">
          <p className="font-display text-xl font-bold">{t('products.none')}</p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Try clearing your search or switching back to all Indian craft categories.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 hover:bg-saffron-300"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            <span>{t('products.reset')}</span>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {displayed.map((p) => (
            <ProductCard key={p.handle} product={p} />
          ))}
        </div>
      )}
    </>
  )
}

function FilterChip({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`inline-flex h-10 items-center rounded-full border px-4 text-xs font-semibold transition-colors ${
        active
          ? 'border-saffron-400 bg-saffron-400 text-obsidian-950 shadow-gold-sm'
          : 'border-border bg-card text-muted-foreground hover:border-saffron-400/50 hover:text-foreground'
      }`}
    >
      {label}
    </Link>
  )
}
