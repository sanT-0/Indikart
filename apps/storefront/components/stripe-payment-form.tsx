'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@indikart/ui'

type StripeJs = {
  elements(options: Record<string, unknown>): {
    create(type: string, options?: Record<string, unknown>): {
      mount(target: HTMLElement): void
      destroy(): void
    }
  }
  confirmPayment(options: Record<string, unknown>): Promise<{
    error?: { message?: string }
    paymentIntent?: { status?: string }
  }>
}

declare global {
  interface Window {
    Stripe?: (publishableKey: string) => StripeJs
  }
}

let stripeScriptPromise: Promise<void> | null = null

function loadStripeScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.Stripe) return Promise.resolve()
  if (stripeScriptPromise) return stripeScriptPromise
  stripeScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://js.stripe.com/v3"]')
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('Stripe.js could not be loaded.')))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://js.stripe.com/v3'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      stripeScriptPromise = null
      reject(new Error('Stripe.js could not be loaded.'))
    }
    document.head.appendChild(script)
  })
  return stripeScriptPromise
}

export function StripePaymentForm({
  publishableKey,
  clientSecret,
  returnUrl,
  onPaid,
  onProcessing,
}: {
  publishableKey: string
  clientSecret: string
  returnUrl: string
  onPaid: () => void
  onProcessing?: () => void
}) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const stripeRef = useRef<StripeJs | null>(null)
  const elementsRef = useRef<ReturnType<StripeJs['elements']> | null>(null)
  const [ready, setReady] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let element: { destroy(): void } | null = null
    setReady(false)
    setError(null)
    loadStripeScript()
      .then(() => {
        if (cancelled || !window.Stripe || !mountRef.current) return
        const stripe = window.Stripe(publishableKey)
        const elements = stripe.elements({
          clientSecret,
          appearance: { theme: 'night' },
        })
        const paymentElement = elements.create('payment')
        paymentElement.mount(mountRef.current)
        stripeRef.current = stripe
        elementsRef.current = elements
        element = paymentElement
        setReady(true)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Payment form could not be loaded.')
      })
    return () => {
      cancelled = true
      element?.destroy()
      stripeRef.current = null
      elementsRef.current = null
    }
  }, [clientSecret, publishableKey])

  async function pay() {
    const stripe = stripeRef.current
    const elements = elementsRef.current
    if (!stripe || !elements) return
    setSubmitting(true)
    setError(null)
    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: returnUrl },
        redirect: 'if_required',
      })
      if (result.error) {
        setError(result.error.message || 'Your payment could not be completed.')
        return
      }
      if (result.paymentIntent?.status === 'succeeded') {
        onPaid()
      } else if (result.paymentIntent?.status === 'processing') {
        if (onProcessing) {
          onProcessing()
        } else {
          setError('Your payment is processing. We will email you once it is confirmed.')
        }
      } else {
        setError('Payment was not completed. Please try again.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Your payment could not be completed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div ref={mountRef} className="min-h-[160px]" />
      {publishableKey.startsWith('pk_test_') && (
        <p className="rounded-xl border border-saffron-400/25 bg-saffron-400/5 p-3 text-xs text-muted-foreground">
          Stripe test mode — use card <span className="font-mono">4242 4242 4242 4242</span>, any future
          expiry, any CVC and any postal code. Decline testing: <span className="font-mono">4000 0000 0000 0002</span>.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-xs text-red-500" role="alert">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="gold"
        size="xl"
        fullWidth
        className="rounded-full"
        disabled={!ready || submitting}
        onClick={pay}
      >
        {submitting ? 'Processing payment…' : 'Pay now'}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
        <span aria-hidden>🔒</span> Card details are handled by Stripe; Indikartz never sees them.
      </p>
    </div>
  )
}
