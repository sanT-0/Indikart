'use client'

import { useRef, useState } from 'react'
import { Button } from '@indikart/ui'
import { verifyRazorpayPayment } from '@/lib/store-client'

type RazorpayResponse = {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

type RazorpayInstance = {
  open(): void
  on(event: string, handler: (response: any) => void): void
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description?: string
  order_id: string
  prefill?: { email?: string }
  theme?: { color?: string }
  handler?: (response: RazorpayResponse) => void
  modal?: { ondismiss?: () => void }
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance
  }
}

let checkoutScriptPromise: Promise<void> | null = null

function loadRazorpayScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.Razorpay) return Promise.resolve()
  if (checkoutScriptPromise) return checkoutScriptPromise
  checkoutScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    )
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () =>
        reject(new Error('Razorpay Checkout could not be loaded.'))
      )
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      checkoutScriptPromise = null
      reject(new Error('Razorpay Checkout could not be loaded.'))
    }
    document.head.appendChild(script)
  })
  return checkoutScriptPromise
}

export function RazorpayPaymentForm({
  keyId,
  razorpayOrderId,
  amount,
  currency,
  email,
  description,
  onPaid,
}: {
  keyId: string
  razorpayOrderId: string
  amount: number
  currency: string
  email: string
  description?: string
  onPaid: () => void
}) {
  const [opening, setOpening] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busyRef = useRef(false)

  async function pay() {
    if (busyRef.current) return
    busyRef.current = true
    setOpening(true)
    setError(null)
    try {
      await loadRazorpayScript()
      if (!window.Razorpay) throw new Error('Razorpay Checkout could not be loaded.')
      const checkout = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: 'Indikartz',
        description,
        order_id: razorpayOrderId,
        prefill: email ? { email } : undefined,
        handler: (response) => {
          void (async () => {
            setVerifying(true)
            try {
              const verified = await verifyRazorpayPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              })
              if (!verified.ok || !verified.body?.ok) {
                throw new Error(verified.body?.message || 'Your payment could not be verified.')
              }
              onPaid()
            } catch (err: unknown) {
              setError(err instanceof Error ? err.message : 'Your payment could not be verified.')
            } finally {
              setVerifying(false)
              setOpening(false)
              busyRef.current = false
            }
          })()
        },
        modal: {
          ondismiss: () => {
            setOpening(false)
            busyRef.current = false
          },
        },
      })
      checkout.on('payment.failed', (response: any) => {
        setError(
          String(response?.error?.description || 'Your payment could not be completed.')
        )
        setOpening(false)
        busyRef.current = false
      })
      checkout.open()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Razorpay Checkout could not be opened.')
      setOpening(false)
      busyRef.current = false
    }
  }

  return (
    <div className="space-y-4">
      {keyId.startsWith('rzp_test_') && (
        <p className="rounded-xl border border-saffron-400/25 bg-saffron-400/5 p-3 text-xs text-muted-foreground">
          Razorpay test mode — use a Razorpay test card or the UPI success flow.
        </p>
      )}
      {error && (
        <p
          className="rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-xs text-red-500"
          role="alert"
        >
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="gold"
        size="xl"
        fullWidth
        className="rounded-full"
        disabled={opening || verifying}
        onClick={() => void pay()}
      >
        {verifying ? 'Verifying payment…' : opening ? 'Complete payment in Razorpay…' : 'Pay now'}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
        <span aria-hidden>🔒</span> UPI, cards, netbanking and wallets are handled by Razorpay;
        Indikartz never sees your card details.
      </p>
    </div>
  )
}
