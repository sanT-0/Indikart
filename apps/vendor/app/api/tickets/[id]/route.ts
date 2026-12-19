import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'
import { fetchVendorTicket } from '@/lib/api'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const { id } = await params
  const result = await fetchVendorTicket(token, id)
  if ('error' in result) {
    return NextResponse.json({ message: result.error }, { status: 404 })
  }
  return NextResponse.json(result)
}
