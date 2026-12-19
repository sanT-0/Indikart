import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { replyAdminTicket } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const body = String(form.get('body') ?? '').trim()
  const url = new URL(id ? `/tickets/${id}` : '/tickets', req.url)
  if (!id || !body) {
    url.searchParams.set('error', 'A reply body is required.')
    return NextResponse.redirect(url, 303)
  }

  const result = await replyAdminTicket(token, id, body)
  if ('error' in result) {
    url.searchParams.set('error', result.error)
  } else {
    url.searchParams.set('done', 'Reply sent — the ticket is now answered.')
  }
  return NextResponse.redirect(url, 303)
}
