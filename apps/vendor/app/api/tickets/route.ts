import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'
import {
  fetchVendorTickets,
  createVendorTicket,
} from '@/lib/api'

export async function GET(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const url = new URL(req.url)
  const status = url.searchParams.get('status') ?? undefined
  const result = await fetchVendorTickets(token, status)
  if ('error' in result) {
    return NextResponse.json({ message: result.error }, { status: 500 })
  }
  return NextResponse.json({ tickets: result.tickets })
}

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const result = await createVendorTicket(token, {
    subject: String(form.get('subject') ?? ''),
    body: String(form.get('body') ?? ''),
    order_id: String(form.get('order_id') ?? '') || undefined,
  })
  const url = new URL('/tickets', req.url)
  if ('error' in result) {
    url.searchParams.set('error', result.error)
  } else {
    url.searchParams.set('created', result.ticket.number)
  }
  return NextResponse.redirect(url, 303)
}
