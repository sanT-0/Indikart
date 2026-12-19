import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { saveAdminCompliance } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const action = String(form.get('action') ?? '')
  const payload: Record<string, string> = {}
  for (const [key, value] of form.entries()) {
    if (key === 'action' || typeof value !== 'string') continue
    payload[key] = value
  }

  try {
    const result = await saveAdminCompliance(token, { action, ...payload })
    if ('error' in result) {
      return NextResponse.redirect(
        new URL(`/compliance?error=${encodeURIComponent(result.error)}`, req.url),
        303
      )
    }
  } catch {
    return NextResponse.redirect(new URL('/compliance?error=backend', req.url), 303)
  }
  return NextResponse.redirect(new URL(`/compliance?saved=${action}`, req.url), 303)
}
