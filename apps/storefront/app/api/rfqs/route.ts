import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Buyer submits a quotation request from the storefront / account area.
export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) {
    return NextResponse.json({ message: 'Sign in as a buyer to request a quotation.' }, { status: 401 })
  }
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 })
  }
  try {
    const result = await storeFetch(
      '/store/rfqs',
      { method: 'POST', body: JSON.stringify(body) },
      token
    )
    return NextResponse.json(result.body, { status: result.status })
  } catch {
    return NextResponse.json(
      { message: 'The quotation request could not be sent. Please try again.' },
      { status: 502 }
    )
  }
}
