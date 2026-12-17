import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { updateSupplierPurchaseOrder, uploadSupplierPoDocument } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

function back(req: Request, key: string, value: string) {
  const url = new URL('/purchase-orders', req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

// Supplier PO form-post handler: confirm/reject/ready/dispatch + document upload.
export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const action = String(form.get('action') ?? '').trim()
  const poId = String(form.get('po_id') ?? '').trim()
  if (!poId) return back(req, 'error', 'Missing purchase order.')

  try {
    if (action === 'status') {
      const result = await updateSupplierPurchaseOrder(
        token,
        poId,
        String(form.get('status') ?? '').trim(),
        String(form.get('note') ?? '').trim() || undefined
      )
      if ('error' in result) return back(req, 'error', result.error)
      return back(req, 'msg', 'Purchase order updated.')
    }
    if (action === 'document') {
      const file = form.get('file')
      if (!(file instanceof File) || !file.size) return back(req, 'error', 'Choose a document to upload.')
      if (file.size > 5 * 1024 * 1024) return back(req, 'error', 'Document is larger than 5 MB.')
      const buffer = Buffer.from(await file.arrayBuffer())
      const result = await uploadSupplierPoDocument(token, poId, {
        kind: String(form.get('kind') ?? 'other').trim(),
        original_name: file.name,
        mime_type: file.type || 'application/octet-stream',
        content_base64: buffer.toString('base64'),
      })
      if ('error' in result) return back(req, 'error', result.error)
      return back(req, 'msg', 'Document uploaded.')
    }
    return back(req, 'error', 'Unknown action.')
  } catch {
    return back(req, 'error', 'Backend unavailable. Try again.')
  }
}
