import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'
import { replyVendorTicket } from '@/lib/api'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const { id } = await params
  const form = await req.formData()
  const result = await replyVendorTicket(token, id, String(form.get('body') ?? ''))
  const url = new URL(`/tickets/${id}`, req.url)
  if ('error' in result) {
    url.searchParams.set('error', result.error)
  } else {
    url.searchParams.set('done', 'Reply sent — the ticket is now answered.')
  }
  return NextResponse.redirect(url, 303)
}
