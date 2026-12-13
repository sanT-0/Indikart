'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck, X } from 'lucide-react'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { exportPriceUsd, formatInr, formatUsd, products } from '@/lib/products'

const FREE_SHIPPING_INR = 99900 // ₹999 in paise

export function CartDrawer() {
  const { cart, items, count, loading, setQty, remove } = useCart()
  const { currency, cartDrawerOpen, setCartDrawerOpen } = useStorefrontPreferences()

  useEffect(() => {
    if (!cartDrawerOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setCartDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cartDrawerOpen, setCartDrawerOpen])

  if (!cartDrawerOpen) return null

  const subtotalInr = cart?.item_total ?? 0
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_INR - subtotalInr)
  const progressPct = Math.min(100, Math.round((subtotalInr / FREE_SHIPPING_INR) * 100))

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="fixed inset-0 bg-obsidian-950/75 backdrop-blur-sm transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card text-card-foreground shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-saffron-400" aria-hidden />
            <h2 className="text-lg font-bold tracking-tight">Your Bag ({count})</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-saffron-400/50 hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* Free shipping indicator */}
        <div className="border-b border-border bg-muted/40 px-6 py-3">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Truck className="h-4 w-4 shrink-0 text-saffron-400" aria-hidden />
            {remainingForFreeShipping === 0 && subtotalInr > 0 ? (
              <span className="text-emerald-500">
                Unlocked free domestic shipping across India!
              </span>
            ) : (
              <span className="text-muted-foreground">
                Add <strong className="text-foreground">{formatInr(remainingForFreeShipping)}</strong>{' '}
                more for free India shipping
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-saffron-500 to-saffron-300 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Loading your bag…</p>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-saffron-400/25 bg-saffron-500/10">
                <ShoppingBag className="h-7 w-7 text-saffron-400" aria-hidden />
              </div>
              <p className="mt-4 text-base font-semibold">Your Indikart bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                Discover verified Indian handicrafts, textiles, and single-origin spices.
              </p>
              <Button
                variant="gold"
                className="mt-6 rounded-full"
                asChild
                onClick={() => setCartDrawerOpen(false)}
              >
                <Link href="/products">Explore Collection</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const match = products.find((p) => p.handle === item.product_handle)
                const lineInr = item.unit_price * item.quantity
                const lineUsd = exportPriceUsd(item.unit_price) * item.quantity
                return (
                  <li key={item.id} className="flex gap-4 py-4">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-obsidian-900">
                      {match?.image ? (
                        <img
                          src={match.image}
                          alt={item.product_title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl" aria-hidden>
                          {match?.emoji ?? '🛍️'}
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.product_handle}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="line-clamp-2 text-sm font-semibold hover:text-saffron-400"
                        >
                          {item.product_title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void remove(item.id)}
                          aria-label={`Remove ${item.product_title}`}
                          className="p-1 text-muted-foreground transition-colors hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>

                      {item.variant_title && (
                        <p className="text-xs text-muted-foreground">{item.variant_title}</p>
                      )}

                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="inline-flex items-center rounded-full border border-border bg-muted/50">
                          <button
                            type="button"
                            onClick={() => void setQty(item.id, item.quantity - 1)}
                            aria-label={`Decrease quantity of ${item.product_title}`}
                            className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => void setQty(item.id, item.quantity + 1)}
                            aria-label={`Increase quantity of ${item.product_title}`}
                            className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-bold">
                            {currency === 'INR' ? formatInr(lineInr) : formatUsd(lineUsd)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {currency === 'INR' ? `≈ ${formatUsd(lineUsd)}` : formatInr(lineInr)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-border bg-muted/30 px-6 py-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Estimated Subtotal</span>
              <div className="text-right">
                <p className="text-xl font-bold">
                  {currency === 'INR'
                    ? formatInr(subtotalInr)
                    : formatUsd(exportPriceUsd(subtotalInr))}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currency === 'INR'
                    ? `Export ≈ ${formatUsd(exportPriceUsd(subtotalInr))}`
                    : `Domestic ${formatInr(subtotalInr)}`}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5">
              <Button
                variant="gold"
                size="lg"
                fullWidth
                className="rounded-full"
                asChild
                onClick={() => setCartDrawerOpen(false)}
              >
                <Link href="/checkout" className="inline-flex items-center justify-center gap-2">
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="default"
                fullWidth
                className="rounded-full"
                asChild
                onClick={() => setCartDrawerOpen(false)}
              >
                <Link href="/cart">View Full Bag</Link>
              </Button>
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
              <span>GST &amp; export customs documentation included</span>
            </p>
          </div>
        )}
      </aside>
    </div>
  )
}
