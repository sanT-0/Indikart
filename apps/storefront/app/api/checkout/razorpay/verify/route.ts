import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Verifies the Razorpay Checkout handler signature on the backend and marks
// the payment captured.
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
      '/store/checkout/razorpay/verify',
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json(
      { message: 'Could not verify Razorpay payment. Please try again.' },
      { status: 502 }
    )
  }
}
