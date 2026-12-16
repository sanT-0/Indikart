'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ShoppingBag } from 'lucide-react'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import type { Product } from '@/lib/products'

export function AddToCart({ product }: { product: Product }) {
  const { add } = useCart()
  const { setCartDrawerOpen, t } = useStorefrontPreferences()
  const [added, setAdded] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <div aria-live="polite">
      <Button
        variant="gold"
        size="xl"
        fullWidth
        className="rounded-full"
        disabled={pending}
        onClick={async () => {
          setPending(true)
          setError(null)
          try {
            await add(product)
            setAdded(true)
            setCartDrawerOpen(true)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setAdded(false), 2200)
          } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : 'Could not add this item to the cart.'
            setError(msg)
          } finally {
            setPending(false)
          }
        }}
      >
        {pending ? (
          <span>{t('bag.adding')}</span>
        ) : added ? (
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" aria-hidden />
            <span>{t('bag.added')}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" aria-hidden />
            <span>{t('bag.add')}</span>
          </span>
        )}
      </Button>
      {error && (
        <p className="mt-2.5 rounded-xl border border-saffron-400/30 bg-saffron-500/10 px-3.5 py-2 text-xs text-saffron-400">
          {error}
        </p>
      )}
    </div>
  )
}
