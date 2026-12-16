import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Proxies the landed-cost estimate to the backend, forwarding the buyer token
// (when signed in) so approved business pricing tiers are applied.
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
      '/store/checkout/estimate',
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json({ message: 'Could not calculate the estimate. Please try again.' }, { status: 502 })
  }
}
