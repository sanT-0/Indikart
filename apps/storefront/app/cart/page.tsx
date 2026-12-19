'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react'
import { Button } from '@indikart/ui'
import { formatCurrency } from '@indikart/ui/utils'
import { useCart } from '@/components/cart-provider'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { products } from '@/lib/products'
import { estimateCheckout, type CheckoutEstimate } from '@/lib/store-client'
import { getDestinationCookie } from '@/lib/destination'

export default function CartPage() {
  const { cart, items, count, loading, setQty, remove, clear } = useCart()
  const { t, locale } = useStorefrontPreferences()
  const [estimate, setEstimate] = useState<CheckoutEstimate | null>(null)
  const [estimateLoading, setEstimateLoading] = useState(false)

  const signature = useMemo(
    () => items.map((item) => `${item.id}:${item.quantity}`).join('|'),
    [items]
  )

  useEffect(() => {
    if (!cart || items.length === 0) {
      setEstimate(null)
      return
    }
    let cancelled = false
    setEstimateLoading(true)
    estimateCheckout({
      cart_id: cart.id,
      country_code: getDestinationCookie(),
    })
      .then((res) => {
        if (!cancelled) setEstimate(res.body?.estimate ?? null)
      })
      .catch(() => {
        if (!cancelled) setEstimate(null)
      })
      .finally(() => {
        if (!cancelled) setEstimateLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [cart, signature, items.length])

  const displayCode = estimate?.display_currency.code ?? 'INR'
  const money = (minor: number) => formatCurrency(Number(minor || 0) / 100, displayCode, locale)
  const lineByKey = (handle: string, variantId?: string | null) =>
    estimate?.lines.find((l) => (variantId && l.variant_id === variantId) || l.handle === handle)
  const blocked = Boolean(estimate?.blocked)
  const issues = estimate?.issues ?? []
  const rfqIssues = issues.filter((issue) => issue.action === 'rfq')
  const hardIssues = issues.filter((issue) => issue.action === 'blocked')
  const destinationBlocked = estimate?.shipping.allowed === false
  const rfqOnly = rfqIssues.length > 0 && hardIssues.length === 0 && !destinationBlocked
  const display = estimate?.breakdown.display

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
            Indikartz Bag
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
              const line = lineByKey(item.product_handle, item.variant_id)
              const lineDisplay = line ? line.display_line_total : item.unit_price * item.quantity
              const lineIssue = estimate?.issues.find(
                (issue) => issue.product_id === line?.product_id
              )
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
                    {line && line.price_source !== 'retail' && (
                      <p className="mt-0.5 text-[11px] font-medium text-emerald-500">
                        {line.price_source === 'tier' ? 'Volume tier price' : 'Wholesale price'} applied ·{' '}
                        {line.unit_code}
                      </p>
                    )}
                    {lineIssue && (
                      <p
                        className={`mt-1 text-xs ${
                          lineIssue.action === 'rfq' ? 'text-saffron-400' : 'text-red-500'
                        }`}
                      >
                        {lineIssue.reason}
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
                    <p className="font-bold">{money(lineDisplay)}</p>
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
            <p className="mt-1 text-xs text-muted-foreground">
              Ship to {estimate?.destination?.name ?? 'India'} · prices in {displayCode}
            </p>

            {estimate?.blocked && hardIssues.length > 0 && (
              <div
                className="mt-4 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-xs text-red-500"
                role="alert"
              >
                <p className="font-semibold">Checkout blocked for this destination</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {hardIssues.map((issue, i) => (
                    <li key={`${issue.product_id}-${i}`}>{issue.reason}</li>
                  ))}
                </ul>
              </div>
            )}

            {estimate?.blocked && hardIssues.length === 0 && destinationBlocked && (
              <div
                className="mt-4 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-xs text-red-500"
                role="alert"
              >
                <p className="font-semibold">Checkout blocked for this destination</p>
                <p className="mt-1">{estimate.shipping.blocked_reason ?? estimate.message}</p>
              </div>
            )}

            {rfqIssues.length > 0 && (
              <div className="mt-4 rounded-xl border border-saffron-400/40 bg-saffron-400/10 p-3 text-xs">
                <p className="font-semibold text-saffron-400">Quotation required for this order</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
                  {rfqIssues.map((issue, i) => (
                    <li key={`${issue.product_id}-${i}`}>{issue.reason}</li>
                  ))}
                </ul>
                <p className="mt-2 text-muted-foreground">
                  Send these items as a quotation request instead. The seller replies with a firm quote
                  you can accept to create the order.
                </p>
              </div>
            )}

            <div className="mt-4 space-y-2 border-b border-border pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                <span className="font-semibold">
                  {display ? money(display.product_total) : '—'}
                </span>
              </div>
              {display && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>{money(display.shipping_total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Handling</span>
                    <span>{money(display.handling_total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duty estimate</span>
                    <span>{money(display.duty_estimate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax</span>
                    <span>{money(display.tax_total)}</span>
                  </div>
                </>
              )}
              {!display && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('cart.shipDuties')}</span>
                  <span className="text-saffron-400">
                    {estimateLoading ? 'Calculating…' : t('cart.calcNext')}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold">{t('cart.total')}</span>
              <span className="font-display text-2xl font-extrabold">
                {display ? money(display.grand_total) : '—'}
              </span>
            </div>
            {estimate?.shipping.min_days && estimate.shipping.max_days && (
              <p className="mt-2 text-xs text-muted-foreground">
                Estimated delivery {estimate.shipping.min_days}–{estimate.shipping.max_days} days ·{' '}
                {estimate.charge_currency} charge, FX 1 {estimate.fx.quote} = ₹
                {estimate.fx.rate_to_inr}
              </p>
            )}

            {rfqOnly ? (
              <Button variant="gold" size="xl" fullWidth asChild className="mt-6 rounded-full">
                <Link href="/account/rfqs/new?from=cart" className="inline-flex items-center justify-center gap-2">
                  <span>Request quotation</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            ) : blocked ? (
              <Button variant="gold" size="xl" fullWidth disabled className="mt-6 rounded-full">
                {t('cart.checkout')}
              </Button>
            ) : (
              <Button variant="gold" size="xl" fullWidth asChild className="mt-6 rounded-full">
                <Link href="/checkout" className="inline-flex items-center justify-center gap-2">
                  <span>{t('cart.checkout')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            )}
            {rfqIssues.length > 0 && !rfqOnly && (
              <Link
                href="/account/rfqs/new?from=cart"
                className="mt-3 block text-center text-sm font-semibold text-saffron-400 underline"
              >
                Request a quotation instead
              </Link>
            )}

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
