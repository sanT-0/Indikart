import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Award, CheckCircle2, Globe, ShieldCheck, Star } from 'lucide-react'
import { AddToCart } from '@/components/add-to-cart'
import { PdpPriceAndSave } from '@/components/pdp-price-display'
import { PdpShippingEstimator } from '@/components/pdp-shipping-estimator'
import { ProductCard } from '@/components/product-card'
import { products } from '@/lib/products'
import { getCatalog, getProductByHandle } from '@/lib/live-products'
import { getT } from '@/lib/i18n/server'

export const revalidate = 60

export function generateStaticParams() {
  return products.map((p) => ({ handle: p.handle }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>
}): Promise<Metadata> {
  const { handle } = await params
  const product = await getProductByHandle(handle)
  if (!product) return { title: 'Product not found' }
  return { title: product.title, description: product.description }
}

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const { t } = await getT()
  const product = await getProductByHandle(handle)
  if (!product) notFound()

  const related = (await getCatalog())
    .filter((p) => p.category === product.category && p.handle !== product.handle)
    .slice(0, 4)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-saffron-400">
          {t('nav.home')}
        </Link>
        <span className="px-2">/</span>
        <Link href="/products" className="hover:text-saffron-400">
          {t('nav.shop')}
        </Link>
        <span className="px-2">/</span>
        <Link
          href={`/products?category=${encodeURIComponent(product.category)}`}
          className="hover:text-saffron-400"
        >
          {t(`cats.${product.category}`)}
        </Link>
        <span className="px-2">/</span>
        <span className="text-foreground">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Studio Gallery Stage */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-saffron-400/20 bg-obsidian-900 shadow-2xl">
            {product.image ? (
              <img
                src={product.image}
                alt={product.title}
                className="aspect-square w-full object-cover"
              />
            ) : (
              <div
                className={`flex aspect-square items-center justify-center bg-gradient-to-br ${product.gradient}`}
              >
                <span className="text-[10rem] leading-none" aria-hidden>
                  {product.emoji}
                </span>
              </div>
            )}

            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/15 bg-obsidian-950/80 px-3 py-1 text-xs font-semibold text-ivory-100 backdrop-blur-md">
                {t(`cats.${product.category}`)}
              </span>
              {product.exportable && (
                <span className="inline-flex items-center gap-1 rounded-full border border-saffron-400/35 bg-obsidian-950/80 px-3 py-1 text-xs font-semibold text-saffron-300 backdrop-blur-md">
                  <Globe className="h-3.5 w-3.5" aria-hidden />
                  <span>DDP Export Eligible</span>
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs text-muted-foreground">
            <div className="rounded-2xl border border-border bg-card px-3 py-3">
              <Award className="mx-auto mb-1 h-4 w-4 text-saffron-400" aria-hidden />
              <span>{t('pdp.verifiedMaker')}</span>
            </div>
            <div className="rounded-2xl border border-border bg-card px-3 py-3">
              <ShieldCheck className="mx-auto mb-1 h-4 w-4 text-saffron-400" aria-hidden />
              <span>GST &amp; COO Docs</span>
            </div>
            <div className="rounded-2xl border border-border bg-card px-3 py-3">
              <CheckCircle2 className="mx-auto mb-1 h-4 w-4 text-saffron-400" aria-hidden />
              <span>{t('pdp.originCertified')}</span>
            </div>
          </div>
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-400/30 bg-saffron-400/10 px-3 py-1 text-xs font-semibold text-saffron-400">
              {product.vendor} · {product.origin}
            </span>
            {product.rating && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Star className="h-3.5 w-3.5 fill-saffron-400 text-saffron-400" aria-hidden />
                <strong className="text-foreground">{product.rating.toFixed(1)}</strong>
                <span>({product.reviewCount ?? 24} reviews)</span>
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {product.title}
          </h1>

          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          <PdpPriceAndSave
            handle={product.handle}
            title={product.title}
            priceInr={product.priceInr}
            priceUsd={product.priceUsd}
          />

          <div className="mt-6">
            <AddToCart product={product} />
          </div>

          <PdpShippingEstimator
            priceInr={product.priceInr}
            priceUsd={product.priceUsd}
            exportable={product.exportable}
          />

          <dl className="mt-7 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-card p-5 text-sm sm:grid-cols-4">
            <Spec label={t('pdp.specOrigin')} value={product.origin} />
            <Spec label={t('pdp.specMaker')} value={product.vendor} />
            <Spec label="HS code" value={product.hsCode || '—'} mono />
            <Spec
              label={t('pdp.exportReady')}
              value={product.exportable ? t('pdp.exportYes') : t('pdp.indiaOnly')}
            />
          </dl>

          <div className="mt-6 rounded-2xl border border-saffron-400/20 bg-muted/40 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
              The Artisan Story
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground/90">{product.story}</p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
                Curated Pairings
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
                {product.category}
              </h2>
            </div>
            <Link
              href={`/products?category=${encodeURIComponent(product.category)}`}
              className="text-sm font-semibold text-saffron-400 hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.handle} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Spec({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className={`mt-1 font-semibold text-foreground ${mono ? 'font-mono text-xs' : ''}`}>
        {value}
      </dd>
    </div>
  )
}
