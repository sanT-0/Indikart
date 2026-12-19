import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'

const backend = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ?? 'http://localhost:9000'

// Streams a finance report CSV from the backend with the server-side session
// token, so the token never reaches the browser.
export async function GET(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.json({ message: 'Sign in.' }, { status: 401 })

  const url = new URL(req.url)
  const dataset = url.searchParams.get('dataset') ?? 'summary'
  const upstream = await fetch(`${backend}/admin/reports?format=csv&dataset=${encodeURIComponent(dataset)}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!upstream.ok) {
    const body = await upstream.json().catch(() => ({}))
    return NextResponse.json({ message: body.message ?? 'Export failed.' }, { status: upstream.status })
  }
  return new NextResponse(await upstream.text(), {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': upstream.headers.get('content-disposition') ?? `attachment; filename="indikartz-reports-${dataset}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
