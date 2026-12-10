'use client'

import { useState } from 'react'
import { Button } from '@indikart/ui'

export function AddToCart({ title }: { title: string }) {
  const [added, setAdded] = useState(false)

  return (
    <Button
      size="xl"
      fullWidth
      onClick={() => {
        setAdded(true)
        window.setTimeout(() => setAdded(false), 2000)
      }}
      aria-live="polite"
    >
      {added ? 'Added to cart ✓' : `Add ${title} to cart`}
    </Button>
  )
}
