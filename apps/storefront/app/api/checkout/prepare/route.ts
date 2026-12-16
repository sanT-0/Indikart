import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Server-side checkout preparation: validates destination, reprices lines from
// approved rules, ensures the destination shipping option and snapshots the cart.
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
      '/store/checkout/prepare',
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json({ message: 'Checkout could not be prepared. Please try again.' }, { status: 502 })
  }
}
