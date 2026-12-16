'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@indikart/ui'

export function QuoteActions({
  rfqId,
  quotationId,
  version,
}: {
  rfqId: string
  quotationId: string
  version: number
}) {
  const router = useRouter()
  const [pending, setPending] = useState<'accept' | 'reject' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showReject, setShowReject] = useState(false)
  const [reason, setReason] = useState('')

  const accept = async () => {
    if (
      !window.confirm(
        `Accept quotation v${version}? This creates an order with these prices, shipping, duties and terms frozen.`
      )
    ) {
      return
    }
    setPending('accept')
    setError(null)
    try {
      const res = await fetch(`/api/rfqs/${encodeURIComponent(rfqId)}/accept`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ quotation_id: quotationId }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(String(body.message ?? 'The quotation could not be accepted.'))
        return
      }
      setMessage(`Order #${body.order.display_id} created from quotation v${version}.`)
      router.push(`/account/orders?rfq_converted=${body.order.display_id}`)
    } catch {
      setError('The quotation could not be accepted. Please try again.')
    } finally {
      setPending(null)
    }
  }

  const reject = async () => {
    setPending('reject')
    setError(null)
    try {
      const res = await fetch(`/api/rfqs/${encodeURIComponent(rfqId)}/reject`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ quotation_id: quotationId, reason }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(String(body.message ?? 'The quotation could not be declined.'))
        return
      }
      setShowReject(false)
      setMessage('Quotation declined. The seller can send a revised version.')
      router.refresh()
    } catch {
      setError('The quotation could not be declined. Please try again.')
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="mt-4 border-t border-border pt-4">
      {message && (
        <p className="mb-3 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mb-3 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-sm text-red-500" role="alert">
          {error}
        </p>
      )}
      {!showReject ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="gold" onClick={() => void accept()} disabled={pending !== null}>
            {pending === 'accept' ? 'Converting to order…' : `Accept v${version} & create order`}
          </Button>
          <Button variant="outline" onClick={() => setShowReject(true)} disabled={pending !== null}>
            Decline
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor={`reject-${quotationId}`} className="text-sm font-medium">
            Reason for declining (optional)
          </label>
          <input
            id={`reject-${quotationId}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. price too high, need faster delivery"
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void reject()} disabled={pending !== null}>
              {pending === 'reject' ? 'Sending…' : 'Confirm decline'}
            </Button>
            <Button variant="ghost" onClick={() => setShowReject(false)} disabled={pending !== null}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
