'use client'

import Link from 'next/link'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import { exportPriceUsd, formatInr, formatUsd } from '@/lib/products'

export default function CartPage() {
  const { cart, items, count, loading, setQty, remove, clear } = useCart()
  const subtotalInr = cart?.item_total ?? 0

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your cart</h1>
          <p className="mt-2 text-muted-foreground">
            {count} {count === 1 ? 'item' : 'items'}
          </p>
        </div>
        {items.length > 0 && (
          <Button variant="ghost" onClick={() => void clear()}>
            Clear cart
          </Button>
        )}
      </div>

      {loading ? (
        <p className="mt-16 text-center text-muted-foreground">Loading your cart…</p>
      ) : items.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-muted-foreground">Your cart is empty.</p>
          <Button asChild className="mt-6">
            <Link href="/products">Browse products</Link>
          </Button>
        </div>
      ) : (
        <>
          <ul className="mt-8 divide-y divide-border rounded-2xl border border-border">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-4 p-4">
                <span className="text-4xl" aria-hidden>
                  🛍️
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.product_handle}`}
                    className="font-semibold hover:text-brand-600"
                  >
                    {item.product_title}
                  </Link>
                  {item.variant_title && (
                    <p className="text-sm text-muted-foreground">{item.variant_title}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="iconSm"
                    aria-label={`Decrease quantity of ${item.product_title}`}
                    onClick={() => void setQty(item.id, item.quantity - 1)}
                  >
                    −
                  </Button>
                  <span className="w-8 text-center text-sm font-medium" aria-live="polite">
                    {item.quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="iconSm"
                    aria-label={`Increase quantity of ${item.product_title}`}
                    onClick={() => void setQty(item.id, item.quantity + 1)}
                  >
                    +
                  </Button>
                </div>
                <div className="w-28 text-right">
                  <p className="font-semibold">{formatInr(item.unit_price * item.quantity)}</p>
                  <p className="text-sm text-muted-foreground">
                    ≈ {formatUsd(exportPriceUsd(item.unit_price) * item.quantity)}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void remove(item.id)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-muted/50 p-5">
            <div>
              <p className="text-sm text-muted-foreground">Subtotal (before shipping & duties)</p>
              <p className="text-2xl font-bold">
                {formatInr(subtotalInr)}{' '}
                <span className="text-base font-normal text-muted-foreground">
                  ≈ {formatUsd(exportPriceUsd(subtotalInr))}
                </span>
              </p>
            </div>
            <Button size="lg" asChild>
              <Link href="/checkout">Checkout</Link>
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Shipping is calculated at checkout. Prices are charged in INR.
          </p>
        </>
      )}
    </div>
  )
}
