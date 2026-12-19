import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Starts/resumes the Stripe PaymentIntent for an order placed through the
// storefront checkout. The client secret is returned to the checkout page so
// Stripe Elements can collect card details without the backend URL leaving the
// Next.js server.
export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 })
  }
  try {
    const token = (await getBuyerToken()) ?? undefined
    const result = await storeFetch(
      '/store/checkout/stripe',
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json({ message: 'Could not start Stripe payment. Please try again.' }, { status: 502 })
  }
}
