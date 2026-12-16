import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Buyer rejects an active quotation; the RFQ stays open for a revised offer.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getBuyerToken()
  if (!token) {
    return NextResponse.json({ message: 'Sign in as a buyer.' }, { status: 401 })
  }
  const { id } = await params
  let body: unknown = {}
  try {
    body = await req.json()
  } catch {
    body = {}
  }
  try {
    const result = await storeFetch(
      `/store/account/rfqs/${encodeURIComponent(id)}/reject`,
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json({ message: 'The quotation could not be declined.' }, { status: 502 })
  }
}
