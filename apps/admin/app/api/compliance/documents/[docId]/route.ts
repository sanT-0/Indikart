import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'

const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

// Streams a private product compliance document to the signed-in operator.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ docId: string }> }
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return new Response('Not signed in', { status: 401 })
  const { docId } = await params
  const res = await fetch(
    `${backend}/admin/compliance/documents/${encodeURIComponent(docId)}`,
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
