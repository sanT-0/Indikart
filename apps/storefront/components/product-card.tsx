'use client'

import Link from 'next/link'
import { ArrowUpRight, Globe, Heart, Star } from 'lucide-react'
import { formatInr, formatUsd, type Product } from '@/lib/products'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

export function ProductCard({ product }: { product: Product }) {
  const { currency, isWishlisted, toggleWishlist, t } = useStorefrontPreferences()
  const saved = isWishlisted(product.handle)

  const primaryPrice =
    currency === 'INR' ? formatInr(product.priceInr) : formatUsd(product.priceUsd)
  const secondaryPrice =
    currency === 'INR' ? `≈ ${formatUsd(product.priceUsd)}` : formatInr(product.priceInr)

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-saffron-400/55 hover:shadow-gold-sm">
      {/* Wishlist Button */}
      <button
        type="button"
        onClick={() => toggleWishlist(product.handle)}
        aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
        aria-pressed={saved}
        className={`absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
          saved
            ? 'border-saffron-400 bg-saffron-400 text-obsidian-950'
            : 'border-white/15 bg-obsidian-950/70 text-ivory-100 hover:border-saffron-400 hover:text-saffron-400'
        }`}
      >
        <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden />
      </button>

      <Link href={`/products/${product.handle}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square overflow-hidden bg-obsidian-900">
          {product.image ? (
            <img
              src={product.image}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${product.gradient}`}
            >
              <span className="text-7xl transition-transform duration-300 group-hover:scale-110" aria-hidden>
                {product.emoji}
              </span>
            </div>
          )}

          {/* Subtle bottom gradient for clean contrast */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-obsidian-950/70 to-transparent"
          />

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-white/15 bg-obsidian-950/75 px-2.5 py-1 text-[11px] font-medium text-ivory-100 backdrop-blur-md">
              {product.category}
            </span>
          </div>

          {product.exportable && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-saffron-400/30 bg-obsidian-950/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-saffron-300 backdrop-blur-md">
              <Globe className="h-3 w-3" aria-hidden />
              <span>{t('card.exportReady')}</span>
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-saffron-500">
              {product.vendor} · {product.origin}
            </p>
            {product.rating && (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
                <Star className="h-3 w-3 fill-saffron-400 text-saffron-400" aria-hidden />
                <span className="text-foreground">{product.rating.toFixed(1)}</span>
              </span>
            )}
          </div>

          <h3 className="mt-1.5 line-clamp-2 font-display text-base font-bold leading-snug text-foreground transition-colors group-hover:text-saffron-400">
            {product.title}
          </h3>

          <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{product.description}</p>
          {((product.tierPrices?.length ?? 0) > 0 || (product.moq ?? 1) > 1) && (
            <p className="mt-1 text-[11px] font-medium text-saffron-400">
              {product.moq != null && product.moq > 1
                ? `MOQ ${product.moq} ${product.unit ?? 'piece'}`
                : 'Bulk orders supported'}
              {(product.tierPrices?.length ?? 0) > 0
                ? ` · from ${Math.min(...(product.tierPrices ?? []).map((t) => t.min_qty))} units pricing`
                : ''}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-3.5">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold tracking-tight text-foreground">
                {primaryPrice}
              </span>
              <span className="text-xs text-muted-foreground">{secondaryPrice}</span>
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-hover:border-saffron-400 group-hover:bg-saffron-400 group-hover:text-obsidian-950">
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}
