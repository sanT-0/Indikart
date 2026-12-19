import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { adminExportOpsAction } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'
import { parseExportOpsForm } from '@/lib/export-ops-form'

function redirectTo(req: Request, key: string, value: string) {
  const url = new URL('/export-ops', req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const parsed = parseExportOpsForm(await req.formData())
  if (!parsed.ok) return redirectTo(req, 'error', parsed.error)

  let result: { ok: true; data?: any } | { error: string }
  try {
    result = await adminExportOpsAction(token, parsed.orderId, parsed.payload)
  } catch {
    return redirectTo(req, 'error', 'Backend unavailable. Try again.')
  }
  if ('error' in result) return redirectTo(req, 'error', result.error)
  return redirectTo(req, 'msg', parsed.success)
}
