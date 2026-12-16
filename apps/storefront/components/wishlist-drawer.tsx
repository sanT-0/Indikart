'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Heart, Trash2, X } from 'lucide-react'
import { Button } from '@indikart/ui'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { formatInr, formatUsd, products } from '@/lib/products'

export function WishlistDrawer() {
  const { wishlist, toggleWishlist, wishlistDrawerOpen, setWishlistDrawerOpen, currency, t } =
    useStorefrontPreferences()

  useEffect(() => {
    if (!wishlistDrawerOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setWishlistDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [wishlistDrawerOpen, setWishlistDrawerOpen])

  if (!wishlistDrawerOpen) return null

  const savedProducts = products.filter((p) => wishlist.includes(p.handle))

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved items"
    >
      <div
        className="fixed inset-0 bg-obsidian-950/75 backdrop-blur-sm"
        onClick={() => setWishlistDrawerOpen(false)}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card text-card-foreground shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 text-saffron-400" aria-hidden />
            <h2 className="text-lg font-bold tracking-tight">{t('wish.title', { count: savedProducts.length })}</h2>
          </div>
          <button
            type="button"
            onClick={() => setWishlistDrawerOpen(false)}
            aria-label="Close wishlist drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-saffron-400/50 hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {savedProducts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-saffron-400/25 bg-saffron-500/10">
                <Heart className="h-7 w-7 text-saffron-400" aria-hidden />
              </div>
              <p className="mt-4 text-base font-semibold">{t('wish.title', { count: 0 })}</p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                Tap the heart icon on any handcrafted product to curate your personal collection.
              </p>
              <Button
                variant="gold"
                className="mt-6 rounded-full"
                asChild
                onClick={() => setWishlistDrawerOpen(false)}
              >
                <Link href="/products">Discover Products</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {savedProducts.map((p) => (
                <li key={p.handle} className="flex items-center gap-4 py-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-obsidian-900">
                    {p.image ? (
                      <img src={p.image} alt={p.title} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl" aria-hidden>
                        {p.emoji}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-saffron-400">
                      {p.origin}
                    </p>
                    <Link
                      href={`/products/${p.handle}`}
                      onClick={() => setWishlistDrawerOpen(false)}
                      className="line-clamp-1 text-sm font-semibold hover:text-saffron-400"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-0.5 text-sm font-bold">
                      {currency === 'INR' ? formatInr(p.priceInr) : formatUsd(p.priceUsd)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(p.handle)}
                    aria-label={`Remove ${p.title} from wishlist`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-red-500/40 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}
