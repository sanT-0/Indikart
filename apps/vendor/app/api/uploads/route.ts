import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { uploadVendorFile } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) {
    return NextResponse.json({ message: 'Not signed in.' }, { status: 401 })
  }

  const body = (await req.json().catch(() => null)) as {
    filename?: string
    mimeType?: string
    content?: string
  } | null
  if (!body?.filename || !body.mimeType || !body.content) {
    return NextResponse.json({ message: 'Invalid upload.' }, { status: 400 })
  }

  const result = await uploadVendorFile(token, {
    filename: body.filename,
    mimeType: body.mimeType,
    content: body.content,
  })
  if ('error' in result) {
    return NextResponse.json({ message: result.error }, { status: 400 })
  }
  return NextResponse.json(result, { status: 201 })
}
