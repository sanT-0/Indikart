import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  adminAssignRfq,
  adminExpireRfqs,
  adminOverrideRfq,
  adminQuoteRfq,
  getAdminMe,
} from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

const toPaise = (value: FormDataEntryValue | null): number | null => {
  const raw = String(value ?? '').trim()
  if (!raw) return 0
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}

const numberOrNull = (value: FormDataEntryValue | null): number | null => {
  const raw = String(value ?? '').trim()
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null
}

function redirectTo(req: Request, path: string, key: string, value: string) {
  const url = new URL(path, req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

// Admin RFQ desk form-post handler: assign, quote on behalf, override, expiry sweep.
export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const me = await getAdminMe(token).catch(() => null)
  if (!me || (me.role !== 'admin' && me.role !== 'ops')) {
    return redirectTo(req, '/rfqs', 'error', 'Your role can view RFQs but cannot change them.')
  }

  const form = await req.formData()
  const intent = String(form.get('intent') ?? '')
  const rfqId = String(form.get('rfq_id') ?? '').trim()
  const detailPath = rfqId ? `/rfqs/${encodeURIComponent(rfqId)}` : '/rfqs'

  try {
    if (intent === 'expire') {
      const result = await adminExpireRfqs(token)
      if ('error' in result) return redirectTo(req, '/rfqs', 'error', result.error)
      return redirectTo(req, '/rfqs', 'saved', 'expired')
    }
    if (!rfqId) return redirectTo(req, '/rfqs', 'error', 'Missing RFQ id.')

    if (intent === 'assign') {
      const payload: Record<string, unknown> = {}
      const vendorId = String(form.get('vendor_id') ?? '').trim()
      const userId = String(form.get('user_id') ?? '').trim()
      if (form.has('vendor_id')) payload.vendor_id = vendorId || null
      if (form.has('user_id')) payload.user_id = userId || null
      payload.note = String(form.get('note') ?? '').trim()
      const result = await adminAssignRfq(token, rfqId, payload)
      if ('error' in result) return redirectTo(req, detailPath, 'error', result.error)
      return redirectTo(req, detailPath, 'saved', 'assigned')
    }

    if (intent === 'quote') {
      const items: Record<string, unknown>[] = []
      for (const [key, value] of form.entries()) {
        if (!key.startsWith('unit_price_')) continue
        const itemId = key.slice('unit_price_'.length)
        const unitPrice = toPaise(value)
        if (unitPrice == null || unitPrice <= 0) {
          return redirectTo(req, detailPath, 'error', 'Enter a valid unit price for every item.')
        }
        items.push({
          rfq_item_id: itemId,
          unit_price: unitPrice,
          lead_time_days: numberOrNull(form.get(`lead_time_${itemId}`)),
        })
      }
      const fees: Record<string, number> = {}
      for (const key of ['shipping_inr', 'handling_inr', 'duty_inr', 'tax_inr'] as const) {
        const paise = toPaise(form.get(key))
        if (paise == null) return redirectTo(req, detailPath, 'error', 'Fees must be zero or greater.')
        fees[key] = paise
      }
      const payload: Record<string, unknown> = {
        items,
        ...fees,
        valid_until: String(form.get('valid_until') ?? '').trim(),
        incoterms: String(form.get('incoterms') ?? '').trim(),
        delivery_min_days: numberOrNull(form.get('delivery_min_days')),
        delivery_max_days: numberOrNull(form.get('delivery_max_days')),
        delivery_text: String(form.get('delivery_text') ?? '').trim(),
        notes: String(form.get('notes') ?? '').trim(),
        terms: String(form.get('terms') ?? '').trim(),
      }
      const vendorId = String(form.get('vendor_id') ?? '').trim()
      if (vendorId) payload.vendor_id = vendorId
      const result = await adminQuoteRfq(token, rfqId, payload)
      if ('error' in result) return redirectTo(req, detailPath, 'error', result.error)
      return redirectTo(req, detailPath, 'saved', 'quote')
    }

    if (intent === 'override') {
      const result = await adminOverrideRfq(token, rfqId, {
        status: String(form.get('status') ?? '').trim(),
        note: String(form.get('note') ?? '').trim(),
      })
      if ('error' in result) return redirectTo(req, detailPath, 'error', result.error)
      return redirectTo(req, detailPath, 'saved', 'override')
    }

    return redirectTo(req, detailPath, 'error', 'Unknown action.')
  } catch {
    return redirectTo(req, detailPath, 'error', 'Backend unavailable. Try again.')
  }
}
