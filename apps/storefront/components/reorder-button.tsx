'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RotateCcw } from 'lucide-react'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'

export function ReorderButton({
  items,
}: {
  items: { variant_id: string | null; quantity: number }[]
}) {
  const { addVariant } = useCart()
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const available = items.filter((item) => item.variant_id)

  if (!available.length) return null

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={async () => {
          setPending(true)
          setError(null)
          try {
            for (const item of available) {
              await addVariant(item.variant_id as string, item.quantity)
            }
            router.push('/cart')
          } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Could not add items to your bag.')
          } finally {
            setPending(false)
          }
        }}
        className="rounded-full"
      >
        <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
        {pending ? 'Adding…' : 'Reorder'}
      </Button>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
