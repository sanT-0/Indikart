import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createVendorQuotation } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

const toPaise = (value: FormDataEntryValue | null): number | null => {
  const raw = String(value ?? '').trim()
  if (!raw) return 0
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}

// Vendor form-post handler: creates or revises a quotation on an RFQ.
export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const rfqId = String(form.get('rfq_id') ?? '').trim()
  if (!rfqId) return NextResponse.redirect(new URL('/rfqs?error=1', req.url), 303)

  const items: Record<string, unknown>[] = []
  for (const [key, value] of form.entries()) {
    if (!key.startsWith('unit_price_')) continue
    const itemId = key.slice('unit_price_'.length)
    const unitPrice = toPaise(value)
    if (unitPrice == null || unitPrice <= 0) {
      return NextResponse.redirect(
        new URL(`/rfqs/${rfqId}?error=${encodeURIComponent('Enter a valid unit price for every item.')}`, req.url),
        303
      )
    }
    const leadRaw = String(form.get(`lead_time_${itemId}`) ?? '').trim()
    const lead = leadRaw ? Number(leadRaw) : null
    items.push({
      rfq_item_id: itemId,
      unit_price: unitPrice,
      lead_time_days: lead != null && Number.isFinite(lead) && lead >= 0 ? Math.round(lead) : null,
    })
  }

  const fees: Record<string, number> = {}
  for (const key of ['shipping_inr', 'handling_inr', 'duty_inr', 'tax_inr'] as const) {
    const paise = toPaise(form.get(key))
    if (paise == null) {
      return NextResponse.redirect(
        new URL(`/rfqs/${rfqId}?error=${encodeURIComponent('Fees must be zero or greater.')}`, req.url),
        303
      )
    }
    fees[key] = paise
  }

  const numberOrNull = (value: FormDataEntryValue | null): number | null => {
    const raw = String(value ?? '').trim()
    if (!raw) return null
    const n = Number(raw)
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : null
  }

  const payload = {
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

  let result: Awaited<ReturnType<typeof createVendorQuotation>>
  try {
    result = await createVendorQuotation(token, rfqId, payload)
  } catch {
    return NextResponse.redirect(
      new URL(`/rfqs/${rfqId}?error=${encodeURIComponent('Backend unavailable. Try again.')}`, req.url),
      303
    )
  }
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/rfqs/${rfqId}?error=${encodeURIComponent(result.error)}`, req.url),
      303
    )
  }
  return NextResponse.redirect(
    new URL(`/rfqs/${rfqId}?saved=${result.quotation.version}`, req.url),
    303
  )
}
