'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Lock, ShieldCheck, Truck } from 'lucide-react'
import { Button, Input, Label } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { checkout, type StoreOrder } from '@/lib/store-client'
import { exportPriceUsd, formatInr, formatUsd } from '@/lib/products'

const FIELDS = [
  { name: 'first_name', key: 'firstName', autoComplete: 'given-name' },
  { name: 'last_name', key: 'lastName', autoComplete: 'family-name' },
  { name: 'address_1', key: 'address', autoComplete: 'street-address', wide: true },
  { name: 'city', key: 'city', autoComplete: 'address-level2' },
  { name: 'province', key: 'state', autoComplete: 'address-level1' },
  { name: 'postal_code', key: 'pin', autoComplete: 'postal-code' },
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
  const { t } = useStorefrontPreferences()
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
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-saffron-400/35 bg-saffron-400/15">
          <CheckCircle2 className="h-8 w-8 text-saffron-400" aria-hidden />
        </div>
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">
          {t('checkout.confirmed', { id: order.display_id })}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {t('checkout.confirmedSub', {
            id: order.display_id,
            amount: formatInr(order.total),
            email: order.email,
          })}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button variant="gold" size="lg" asChild className="rounded-full">
            <Link href={`/order/${order.id}?email=${encodeURIComponent(order.email)}`}>
              {t('checkout.trackOrder')}
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild className="rounded-full">
            <Link href="/products">{t('checkout.continueShopping')}</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (loading || !cart || items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-muted-foreground">Loading checkout…</div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
            {t('checkout.secure')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            {t('checkout.review')}
          </h1>
        </div>

        <ol className="flex items-center gap-2 text-xs font-semibold">
          {[
            t('checkout.stepAddress'),
            t('checkout.stepShipping'),
            t('checkout.stepPayment'),
            t('checkout.stepReview'),
          ].map((step, i) => (
            <li
              key={step}
              className={`rounded-full border px-3 py-1 ${
                i === 0
                  ? 'border-saffron-400 bg-saffron-400 text-obsidian-950'
                  : 'border-border bg-card text-muted-foreground'
              }`}
            >
              {i + 1}. {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          className="space-y-5 rounded-3xl border border-border bg-card p-6 sm:p-8 lg:col-span-7"
          onSubmit={async (e) => {
            e.preventDefault()
            setPending(true)
            setError(null)
            try {
              const placed = await checkout(cart.id, { email, ...values })
              setOrder(placed)
              reset()
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : 'The order could not be placed.'
              setError(msg)
            } finally {
              setPending(false)
            }
          }}
        >
          <div>
            <Label htmlFor="email">{t('checkout.email')}</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 rounded-xl"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <div
                key={field.name}
                className={'wide' in field && field.wide ? 'sm:col-span-2' : undefined}
              >
                <Label htmlFor={field.name}>{t(`checkout.${field.key}`)}</Label>
                <Input
                  id={field.name}
                  required
                  autoComplete={field.autoComplete}
                  value={values[field.name]}
                  onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                  className="mt-1.5 rounded-xl"
                />
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-saffron-400/25 bg-saffron-400/5 p-4 text-xs text-muted-foreground">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-saffron-400" aria-hidden />
            <span>
              Ships within India. Payment is collected offline for this test build.
            </span>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <Button
            type="submit"
            variant="gold"
            size="xl"
            fullWidth
            className="rounded-full"
            disabled={pending}
          >
            {pending
              ? t('checkout.placing')
              : t('checkout.place', { amount: formatInr(cart.item_total) })}
          </Button>
        </form>

        <aside className="h-fit rounded-3xl border border-saffron-400/25 bg-card p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold">Order Summary</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>

          <ul className="mt-4 divide-y divide-border text-sm">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.product_title}</p>
                  <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                </div>
                <span className="shrink-0 font-semibold">
                  {formatInr(item.unit_price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total (INR)</span>
              <span className="font-display text-xl font-extrabold">
                {formatInr(cart.item_total)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Export reference</span>
              <span>≈ {formatUsd(exportPriceUsd(cart.item_total))}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
            <span>Encrypted checkout · Verified Indikart fulfillment</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
            <span>GST tax invoice included with every India shipment</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
