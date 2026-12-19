import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { moderateReview } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const id = String(form.get('id') ?? '')
  const status = String(form.get('status') ?? '')
  const note = String(form.get('note') ?? '')
  const url = new URL('/reviews', req.url)
  if (!id || (status !== 'published' && status !== 'rejected')) {
    url.searchParams.set('error', 'Invalid moderation request.')
    return NextResponse.redirect(url, 303)
  }

  const result = await moderateReview(token, id, status, note)
  if ('error' in result) {
    url.searchParams.set('error', result.error)
  } else {
    url.searchParams.set('moderated', status === 'published' ? 'published' : 'rejected')
  }
  return NextResponse.redirect(url, 303)
}
