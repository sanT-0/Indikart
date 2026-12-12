import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createVendorProduct, type NewVendorProduct } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) {
    return NextResponse.json({ message: 'Not signed in.' }, { status: 401 })
  }

  const body = (await req.json().catch(() => null)) as NewVendorProduct | null
  if (!body) {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 })
  }

  const result = await createVendorProduct(token, body)
  if ('error' in result) {
    return NextResponse.json({ message: result.error }, { status: 400 })
  }
  return NextResponse.json(result, { status: 201 })
}
