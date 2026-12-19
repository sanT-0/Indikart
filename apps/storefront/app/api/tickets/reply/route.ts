import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Buyer reply on their own ticket.
export async function POST(req: Request) {
  const token = await getBuyerToken()
  if (!token) {
    return NextResponse.redirect(new URL('/login?next=/account/tickets', req.url), 303)
  }

  const form = await req.formData()
  const ticketId = String(form.get('ticket_id') ?? '')
  const body = String(form.get('body') ?? '')

  const result = await storeFetch(
    `/store/tickets/${encodeURIComponent(ticketId)}/reply`,
    { method: 'POST', body: JSON.stringify({ body }) },
    token
  )

  const back = new URL(
    result.ok
      ? `/account/tickets/${encodeURIComponent(ticketId)}?replied=1`
      : `/account/tickets/${encodeURIComponent(ticketId)}?error=${encodeURIComponent(String(result.body?.message ?? 'Could not send reply.'))}`,
    req.url
  )
  return NextResponse.redirect(back, 303)
}
