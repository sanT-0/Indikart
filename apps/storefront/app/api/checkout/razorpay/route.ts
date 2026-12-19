import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Starts/resumes a Razorpay Order for an order placed through the storefront
// checkout. Checkout.js needs only the returned order id and public key id.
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
      '/store/checkout/razorpay',
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json(
      { message: 'Could not start Razorpay payment. Please try again.' },
      { status: 502 }
    )
  }
}
