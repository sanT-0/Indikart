import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { reviewAdminVendorKycdocument } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

// Streams a private KYC document to the signed-in operator.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.json({ message: 'Not signed in.' }, { status: 401 })
  const { id, docId } = await params
  const res = await fetch(
    `${backend}/admin/vendor-applications/${encodeURIComponent(id)}/documents/${encodeURIComponent(docId)}`,
    { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' }
  )
  if (!res.ok) return new Response('Document not found', { status: res.status || 404 })
  return new Response(await res.arrayBuffer(), {
    headers: {
      'content-type': res.headers.get('content-type') ?? 'application/octet-stream',
      'content-disposition': res.headers.get('content-disposition') ?? 'attachment',
      'cache-control': 'private, no-store',
    },
  })
}

// Operator review action for a single KYC document.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)
  const { id, docId } = await params
  const form = await req.formData()
  const status = String(form.get('status') ?? '')
  if (status !== 'verified' && status !== 'rejected') {
    return NextResponse.redirect(new URL('/vendors?error=invalid', req.url), 303)
  }
  try {
    const result = await reviewAdminVendorKycdocument(token, id, docId, status)
    if ('error' in result) {
      return NextResponse.redirect(
        new URL(`/vendors?error=${encodeURIComponent(result.error)}`, req.url),
        303
      )
    }
  } catch {
    return NextResponse.redirect(new URL('/vendors?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL(`/vendors?saved=doc-${status}`, req.url), 303)
}
