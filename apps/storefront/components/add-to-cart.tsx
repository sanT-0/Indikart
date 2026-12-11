'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import type { Product } from '@/lib/products'

export function AddToCart({ product }: { product: Product }) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <div aria-live="polite">
      <Button
        size="xl"
        fullWidth
        disabled={pending}
        onClick={async () => {
          setPending(true)
          setError(null)
          try {
            await add(product)
            setAdded(true)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setAdded(false), 2000)
          } catch (e: any) {
            setError(e.message ?? 'Could not add this item to the cart.')
          } finally {
            setPending(false)
          }
        }}
      >
        {pending ? 'Adding…' : added ? 'Added to cart ✓' : 'Add to cart'}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
