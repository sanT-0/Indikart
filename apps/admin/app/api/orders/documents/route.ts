import { cookies } from 'next/headers'
import { fetchOrderDocument } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

// Streams an order PDF through the admin session so the backend token never
// reaches the browser.
export async function GET(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const url = new URL(req.url)
  const id = url.searchParams.get('id') ?? ''
  const kind = url.searchParams.get('kind') ?? 'auto'

  if (!token || !id) return new Response('Not signed in', { status: 401 })

  const backend = await fetchOrderDocument(token, id, kind)
  if (!backend.ok) return new Response('Could not generate the document', { status: backend.status })

  return new Response(await backend.arrayBuffer(), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': backend.headers.get('content-disposition') ?? 'inline',
    },
  })
}
