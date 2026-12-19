import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'

const backend = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  'http://localhost:9000'
).replace(/\/$/, '')

// Streams a private RFQ attachment to the authenticated vendor.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.json({ message: 'Not signed in.' }, { status: 401 })
  const { id, attachmentId } = await params
  const res = await fetch(
    `${backend}/vendor/rfqs/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}`,
    { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' }
  )
  const body = await res.json().catch(() => ({}))
  const attachment = body?.attachment
  if (!res.ok || !attachment?.content_base64) {
    return NextResponse.json({ message: 'Attachment not found.' }, { status: res.status || 404 })
  }
  const bytes = Buffer.from(attachment.content_base64, 'base64')
  const safeName = String(attachment.file_name || 'attachment').replace(/["\\\r\n]/g, '_')
  return new Response(bytes, {
    headers: {
      'content-type': attachment.mime_type || 'application/octet-stream',
      'content-disposition': `attachment; filename="${safeName}"`,
      'cache-control': 'private, no-store',
    },
  })
}
