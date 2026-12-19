import { cookies } from 'next/headers'
import { fetchPoDocument } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

// Streams a private supplier PO document through the admin session.
export async function GET(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const url = new URL(req.url)
  const poId = url.searchParams.get('po') ?? ''
  const docId = url.searchParams.get('doc') ?? ''
  if (!token || !poId || !docId) return new Response('Not signed in', { status: 401 })

  const backend = await fetchPoDocument(token, poId, docId)
  if (!backend.ok) return new Response('Could not load the document', { status: backend.status })

  return new Response(await backend.arrayBuffer(), {
    headers: {
      'content-type': backend.headers.get('content-type') ?? 'application/octet-stream',
      'content-disposition': backend.headers.get('content-disposition') ?? 'attachment',
    },
  })
}
