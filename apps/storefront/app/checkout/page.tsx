'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, Input, Label } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import { checkout, type StoreOrder } from '@/lib/store-client'
import { formatInr } from '@/lib/products'

const FIELDS = [
  { name: 'first_name', label: 'First name', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', autoComplete: 'family-name' },
  { name: 'address_1', label: 'Address', autoComplete: 'street-address', wide: true },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'province', label: 'State', autoComplete: 'address-level1' },
  { name: 'postal_code', label: 'PIN code', autoComplete: 'postal-code' },
] as const

type FieldName = (typeof FIELDS)[number]['name']

export default function CheckoutPage() {
  const { cart, items, loading, reset } = useCart()
  const router = useRouter()
  const [values, setValues] = useState<Record<FieldName, string>>({
    first_name: '',
    last_name: '',
    address_1: '',
    city: '',
    province: '',
    postal_code: '',
  })
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [order, setOrder] = useState<StoreOrder | null>(null)

  useEffect(() => {
    if (!loading && !cart && !order) router.replace('/cart')
  }, [loading, cart, order, router])

  if (order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <p className="text-5xl" aria-hidden>
          🎉
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Order placed</h1>
        <p className="mt-2 text-muted-foreground">
          Order #{order.display_id} for {formatInr(order.total)} is confirmed. We&apos;ll email{' '}
          {order.email} with tracking details.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href={`/order/${order.id}?email=${encodeURIComponent(order.email)}`}>
              Track order
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/products">Continue shopping</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (loading || !cart || items.length === 0) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-muted-foreground">Loading checkout…</div>
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
      <p className="mt-2 text-muted-foreground">
        {items.length} {items.length === 1 ? 'item' : 'items'} · {formatInr(cart.item_total)}
      </p>

      <form
        className="mt-8 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault()
          setPending(true)
          setError(null)
          try {
            const placed = await checkout(cart.id, { email, ...values })
            setOrder(placed)
            reset()
          } catch (err: any) {
            setError(err.message ?? 'The order could not be placed.')
          } finally {
            setPending(false)
          }
        }}
      >
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.name} className={'wide' in field && field.wide ? 'sm:col-span-2' : undefined}>
              <Label htmlFor={field.name}>{field.label}</Label>
              <Input
                id={field.name}
                required
                autoComplete={field.autoComplete}
                value={values[field.name]}
                onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                className="mt-1"
              />
            </div>
          ))}
        </div>

        <p className="text-sm text-muted-foreground">
          Ships within India. Payment is collected offline for this test build.
        </p>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button type="submit" size="xl" fullWidth disabled={pending}>
          {pending ? 'Placing order…' : `Place order · ${formatInr(cart.item_total)}`}
        </Button>
      </form>
    </div>
  )
}
