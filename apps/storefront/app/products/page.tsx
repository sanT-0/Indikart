import Link from 'next/link'
import type { Metadata } from 'next'
import { CatalogBrowser } from '@/components/catalog-browser'
import { filterProducts } from '@/lib/products'
import { getCatalog } from '@/lib/live-products'
import { searchWithMeili } from '@/lib/search'
import { getT } from '@/lib/i18n/server'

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
  const { t } = await getT()
  const query = q?.trim()
  // Text search goes through Meilisearch when it's configured; the in-memory
  // filter covers everything else (category chips, no query, Meili down).
  const list =
    (query ? await searchWithMeili(query, active) : null) ??
    filterProducts(await getCatalog(), { category: active, q: query })
  const heading = active
    ? t(`cats.${active}`)
    : query
      ? t('products.resultsFor', { q: query })
      : t('products.allTitle')

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-4 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-saffron-400">
          {t('nav.home')}
        </Link>
        <span className="px-2">/</span>
        <span className="text-foreground">{t('nav.shop')}</span>
        {active && (
          <>
            <span className="px-2">/</span>
            <span className="text-saffron-400">{t(`cats.${active}`)}</span>
          </>
        )}
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
            Indikart Marketplace
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {heading}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {list.length} {t('products.pieces')}
          {active
            ? ` ${t('products.inCategory', { category: t(`cats.${active}`) })}`
            : query
              ? ` ${t('products.found')}`
              : ` ${t('products.fromMakers')}`}
        </p>
      </div>

      <CatalogBrowser items={list} activeCategory={active} query={query} />
    </div>
  )
}
