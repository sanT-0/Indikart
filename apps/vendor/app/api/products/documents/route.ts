import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { fetchVendorProductDocument, uploadVendorProductDocument } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

// Private product compliance document proxy: GET streams a doc, POST uploads
// one (base64 JSON). The vendor token stays server-side.
export async function GET(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const url = new URL(req.url)
  const productId = url.searchParams.get('product') ?? ''
  const docId = url.searchParams.get('doc') ?? ''
  if (!token || !productId || !docId) return new Response('Not signed in', { status: 401 })

  const backend = await fetchVendorProductDocument(token, productId, docId)
  if (!backend.ok) return new Response('Could not load the document', { status: backend.status })

  return new Response(await backend.arrayBuffer(), {
    headers: {
      'content-type': backend.headers.get('content-type') ?? 'application/octet-stream',
      'content-disposition':
        backend.headers.get('content-disposition') ?? `attachment; filename="${docId}"`,
      'cache-control': 'private, no-store',
    },
  })
}

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.json({ message: 'Not signed in.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as {
    product?: string
    file_name?: string
    mime_type?: string
    content_base64?: string
    kind?: string
  } | null
  if (!body?.product || !body.file_name || !body.mime_type || !body.content_base64) {
    return NextResponse.json({ message: 'Invalid document upload.' }, { status: 400 })
  }

  const result = await uploadVendorProductDocument(token, body.product, {
    file_name: body.file_name,
    mime_type: body.mime_type,
    content_base64: body.content_base64,
    kind: body.kind,
  })
  if ('error' in result) {
    return NextResponse.json({ message: result.error }, { status: 400 })
  }
  return NextResponse.json(result, { status: 201 })
}