'use client'

import Link from 'next/link'
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { exportPriceUsd, formatInr, formatUsd, products } from '@/lib/products'

export default function CartPage() {
  const { cart, items, count, loading, setQty, remove, clear } = useCart()
  const { currency, t } = useStorefrontPreferences()
  const subtotalInr = cart?.item_total ?? 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
            Indikart Bag
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">{t('cart.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {count} {t('products.pieces')}
          </p>
        </div>
        {items.length > 0 && (
          <Button variant="ghost" onClick={() => void clear()} className="rounded-full">
            {t('cart.clear')}
          </Button>
        )}
      </div>

      {loading ? (
        <p className="mt-16 text-center text-muted-foreground">{t('drawer.loading')}</p>
      ) : items.length === 0 ? (
        <div className="mt-12 flex flex-col items-center rounded-3xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-saffron-400/30 bg-saffron-400/10">
            <ShoppingBag className="h-7 w-7 text-saffron-400" aria-hidden />
          </div>
          <p className="mt-4 font-display text-xl font-bold">{t('cart.empty')}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Explore handcrafted Indian textiles, brassware, teas, and botanicals.
          </p>
          <Button variant="gold" size="lg" asChild className="mt-6 rounded-full">
            <Link href="/products">{t('cart.browse')}</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card lg:col-span-8">
            {items.map((item) => {
              const match = products.find((p) => p.handle === item.product_handle)
              const lineInr = item.unit_price * item.quantity
              const lineUsd = exportPriceUsd(item.unit_price) * item.quantity
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-4 p-5">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-obsidian-900">
                    {match?.image ? (
                      <img
                        src={match.image}
                        alt={item.product_title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-4xl" aria-hidden>
                        {match?.emoji ?? '🛍️'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.product_handle}`}
                      className="font-display text-base font-bold hover:text-saffron-400"
                    >
                      {item.product_title}
                    </Link>
                    {item.variant_title && (
                      <p className="text-xs text-muted-foreground">{item.variant_title}</p>
                    )}
                    {match && (
                      <p className="mt-0.5 text-xs text-saffron-400">
                        {match.vendor} · {match.origin}
                      </p>
                    )}
                  </div>
                  <div className="inline-flex items-center rounded-full border border-border bg-muted/50">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.product_title}`}
                      onClick={() => void setQty(item.id, item.quantity - 1)}
                      className="flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold" aria-live="polite">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.product_title}`}
                      onClick={() => void setQty(item.id, item.quantity + 1)}
                      className="flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                  <div className="w-28 text-right">
                    <p className="font-bold">
                      {currency === 'INR' ? formatInr(lineInr) : formatUsd(lineUsd)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {currency === 'INR' ? `≈ ${formatUsd(lineUsd)}` : formatInr(lineInr)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.product_title}`}
                    onClick={() => void remove(item.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-red-500/40 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="h-fit rounded-3xl border border-saffron-400/25 bg-card p-6 lg:col-span-4">
            <h2 className="font-display text-lg font-bold">{t('cart.summary')}</h2>
            <div className="mt-4 space-y-2 border-b border-border pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                <span className="font-semibold">{formatInr(subtotalInr)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.exportEquiv')}</span>
                <span className="text-muted-foreground">
                  ≈ {formatUsd(exportPriceUsd(subtotalInr))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.shipDuties')}</span>
                <span className="text-saffron-400">{t('cart.calcNext')}</span>
              </div>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold">{t('cart.total')}</span>
              <span className="font-display text-2xl font-extrabold">
                {currency === 'INR'
                  ? formatInr(subtotalInr)
                  : formatUsd(exportPriceUsd(subtotalInr))}
              </span>
            </div>

            <Button variant="gold" size="xl" fullWidth asChild className="mt-6 rounded-full">
              <Link href="/checkout" className="inline-flex items-center justify-center gap-2">
                <span>{t('cart.checkout')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>

            <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-saffron-400" aria-hidden />
              <span>{t('cart.inrNotice')}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
