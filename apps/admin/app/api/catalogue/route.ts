import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { saveAdminCatalogue } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const entity = String(form.get('entity') ?? '')
  const action = String(form.get('action') ?? 'upsert')
  const data: Record<string, unknown> = {}
  for (const [key, value] of form.entries()) {
    if (['entity', 'action', 'checkbox_form'].includes(key)) continue
    if (value instanceof File) continue
    data[key] = String(value)
  }
  if (form.has('checkbox_form')) {
    for (const key of ['is_active', 'is_export_destination']) {
      if (key in data) continue
      data[key] = form.has(key) ? 'true' : 'false'
    }
  }

  let result: { ok?: true; error?: string }
  try {
    result = await saveAdminCatalogue(token, { entity, action, data })
  } catch {
    return NextResponse.redirect(new URL('/catalogue?error=backend', req.url), 303)
  }
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/catalogue?error=${encodeURIComponent(result.error ?? 'save')}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL(`/catalogue?saved=${action}`, req.url), 303)
}
