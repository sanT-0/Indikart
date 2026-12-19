import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { setAdminTicketStatus } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const status = String(form.get('status') ?? '')
  const url = new URL(id ? `/tickets/${id}` : '/tickets', req.url)
  if (!id || (status !== 'open' && status !== 'closed')) {
    url.searchParams.set('error', 'Invalid status request.')
    return NextResponse.redirect(url, 303)
  }

  const result = await setAdminTicketStatus(token, id, status)
  if ('error' in result) {
    url.searchParams.set('error', result.error)
  } else {
    url.searchParams.set('done', status === 'closed' ? 'Ticket closed.' : 'Ticket reopened.')
  }
  return NextResponse.redirect(url, 303)
}
