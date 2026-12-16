import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { moderateAdminProduct } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

const num = (value: FormDataEntryValue | null) => {
  const raw = String(value ?? '').trim()
  if (!raw) return undefined
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : NaN
}

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const status = String(form.get('status') ?? '')
  const reason = String(form.get('reason') ?? '').trim()
  const priceInr = num(form.get('price_inr'))
  const priceUsd = num(form.get('price_usd'))
  const stock = num(form.get('stock'))

  if (!token || !id) {
    return NextResponse.redirect(new URL('/products?error=1', req.url), 303)
  }
  if (priceInr !== undefined && Number.isNaN(priceInr)) {
    return NextResponse.redirect(
      new URL(`/products?error=${encodeURIComponent('India price must be a number.')}`, req.url),
      303
    )
  }
  if (priceUsd !== undefined && Number.isNaN(priceUsd)) {
    return NextResponse.redirect(
      new URL(`/products?error=${encodeURIComponent('Export price must be a number.')}`, req.url),
      303
    )
  }
  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
    return NextResponse.redirect(
      new URL(`/products?error=${encodeURIComponent('Stock must be a whole number of zero or more.')}`, req.url),
      303
    )
  }

  const result = await moderateAdminProduct(token, id, {
    status: status === 'published' || status === 'draft' ? status : undefined,
    reason: reason || undefined,
    price_inr: priceInr,
    price_usd: priceUsd,
    stock,
  })
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/products?error=${encodeURIComponent(result.error)}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL('/products?updated=1', req.url), 303)
}
