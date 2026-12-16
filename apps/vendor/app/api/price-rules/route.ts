import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createVendorPriceRule } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const productId = String(form.get('product_id') ?? '')
  const minQty = Number(form.get('min_qty'))
  const maxRaw = String(form.get('max_qty') ?? '').trim()
  const unitPrice = Number(form.get('unit_price'))
  const currency = String(form.get('currency_code') ?? 'inr')
  const kind = String(form.get('kind') ?? 'tier')
  const buyerType = String(form.get('buyer_type') ?? 'all')
  const validFrom = String(form.get('valid_from') ?? '').trim()
  const validUntil = String(form.get('valid_until') ?? '').trim()

  if (!productId || !Number.isInteger(minQty) || minQty < 1 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
    return NextResponse.redirect(new URL('/products/pricing?error=invalid', req.url), 303)
  }

  const result = await createVendorPriceRule(token, {
    product_id: productId,
    kind,
    buyer_type: buyerType,
    min_qty: minQty,
    max_qty: maxRaw ? Number(maxRaw) : null,
    unit_price: Math.round(unitPrice * 100),
    currency_code: currency,
    valid_from: validFrom || null,
    valid_until: validUntil || null,
  })
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/products/pricing?error=${encodeURIComponent(result.error)}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL('/products/pricing?saved=1', req.url), 303)
}
