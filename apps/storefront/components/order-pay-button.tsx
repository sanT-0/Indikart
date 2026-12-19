'use client'

import { useState } from 'react'
import { Button } from '@indikart/ui'
import { createRazorpayPayment, createStripePayment } from '@/lib/store-client'
import { RazorpayPaymentForm } from './razorpay-payment-form'
import { StripePaymentForm } from './stripe-payment-form'

// Resume/resolve payment for an order whose online checkout was interrupted.
export function OrderPayButton({
  orderId,
  email,
  displayId,
  total,
  provider,
}: {
  orderId: string
  email: string
  displayId: number
  total: number
  provider?: 'stripe' | 'razorpay' | null
}) {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ''
  const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? ''
  const mode: 'stripe' | 'razorpay' | null =
    provider === 'razorpay'
      ? 'razorpay'
      : provider === 'stripe'
        ? 'stripe'
        : publishableKey
          ? 'stripe'
          : razorpayKeyId
            ? 'razorpay'
            : null
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [razorpayStart, setRazorpayStart] = useState<{ orderId: string; keyId: string } | null>(null)
  const [starting, setStarting] = useState(false)
  const [paid, setPaid] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!mode) return null
  if (paid) {
    return (
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
        Payment received for order #{displayId}. Your confirmation email will arrive shortly.
      </div>
    )
  }
  if (processing) {
    return (
      <div className="mt-4 rounded-xl border border-saffron-400/30 bg-saffron-400/10 p-4 text-sm text-muted-foreground">
        Payment for order #{displayId} is processing. We will email you once it is confirmed.
      </div>
    )
  }
  if (mode === 'stripe' && clientSecret) {
    const base = (
      process.env.NEXT_PUBLIC_STORE_URL ||
      (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000')
    ).replace(/\/$/, '')
    const returnUrl = `${base}/order/${orderId}?email=${encodeURIComponent(email)}`
    return (
      <div className="mt-4 max-w-md">
        <StripePaymentForm
          publishableKey={publishableKey}
          clientSecret={clientSecret}
          returnUrl={returnUrl}
          onPaid={() => setPaid(true)}
          onProcessing={() => setProcessing(true)}
        />
      </div>
    )
  }
  if (mode === 'razorpay' && razorpayStart) {
    return (
      <div className="mt-4 max-w-md">
        <RazorpayPaymentForm
          keyId={razorpayStart.keyId}
          razorpayOrderId={razorpayStart.orderId}
          amount={total}
          currency="INR"
          email={email}
          description={`Order #${displayId}`}
          onPaid={() => setPaid(true)}
        />
      </div>
    )
  }

  const start = async () => {
    setStarting(true)
    setError(null)
    try {
      if (mode === 'razorpay') {
        const started = await createRazorpayPayment({ order_id: orderId, email })
        if (!started.ok || !started.body?.razorpay_order_id || !started.body?.razorpay_key_id) {
          throw new Error(started.body?.message || 'Razorpay payment could not be started.')
        }
        setRazorpayStart({
          orderId: started.body.razorpay_order_id,
          keyId: started.body.razorpay_key_id,
        })
      } else {
        const started = await createStripePayment({ order_id: orderId, email })
        if (!started.ok || !started.body?.client_secret) {
          throw new Error(started.body?.message || 'Stripe payment could not be started.')
        }
        setClientSecret(started.body.client_secret)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment could not be started.')
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="mt-4">
      {error && (
        <p className="mb-2 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-xs text-red-500" role="alert">
          {error}
        </p>
      )}
      <Button type="button" variant="gold" disabled={starting} onClick={() => void start()} className="rounded-full">
        {starting ? 'Starting payment…' : 'Pay now'}
      </Button>
      <p className="mt-1 text-xs text-muted-foreground">
        Complete the {`₹${(Number(total || 0) / 100).toLocaleString('en-IN')}`} payment for this order.
      </p>
    </div>
  )
}
