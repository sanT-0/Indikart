import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Submits a product review with the buyer's session token. The backend
// enforces the real gates (delivered order, membership, no duplicates).
export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) {
    return NextResponse.redirect(new URL('/login?next=/account/reviews', req.url), 303)
  }

  const form = await req.formData()
  const orderId = String(form.get('order_id') ?? '')
  const productId = String(form.get('product_id') ?? '')
  const lineItemId = String(form.get('order_line_item_id') ?? '')
  const rating = Number(form.get('rating'))
  const title = String(form.get('title') ?? '')
  const body = String(form.get('body') ?? '')

  const result = await storeFetch(
    '/store/reviews',
    {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        product_id: productId,
        order_line_item_id: lineItemId || null,
        rating,
        title,
        body,
      }),
    },
    token
  )

  const back = new URL(
    result.ok
      ? `/account/reviews?submitted=1&order_id=${encodeURIComponent(orderId)}`
      : `/account/reviews?order_id=${encodeURIComponent(orderId)}&product_id=${encodeURIComponent(productId)}&error=${encodeURIComponent(String(result.body?.message ?? 'Could not submit review.'))}`,
    req.url
  )
  return NextResponse.redirect(back, 303)
}
