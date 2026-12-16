import { NextResponse } from 'next/server'
import { getBuyerToken, storeFetch } from '@/lib/auth'

// Streams a private RFQ attachment to the signed-in owner only.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
  const token = await getBuyerToken()
  if (!token) {
    return NextResponse.json({ message: 'Sign in as a buyer.' }, { status: 401 })
  }
  const { id, attachmentId } = await params
  try {
    const result = await storeFetch(
      `/store/account/rfqs/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}`,
      {},
      token
    )
    const attachment = result.body?.attachment
    if (!result.ok || !attachment?.content_base64) {
      return NextResponse.json(
        { message: result.body?.message ?? 'Attachment not found.' },
        { status: result.status || 404 }
      )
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
  } catch {
    return NextResponse.json({ message: 'Attachment could not be downloaded.' }, { status: 502 })
  }
}
