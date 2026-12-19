import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Phase 8 security: CSRF origin check for every admin API mutation. Browsers
// send Origin on cross-site AND same-site POSTs; a mismatched Origin means a
// foreign site is trying to ride the HttpOnly session cookie (which is
// sameSite=lax, the baseline defence — this is defence in depth). Requests
// without an Origin header (curl, server-to-server) pass; they cannot carry
// the session cookie cross-site anyway.
export function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origin = request.headers.get('origin')
    if (origin) {
      try {
        const originHost = new URL(origin).host
        const requestHost = request.headers.get('host') ?? new URL(request.url).host
        if (originHost !== requestHost.toLowerCase()) {
          return NextResponse.json({ message: 'Cross-origin request blocked.' }, { status: 403 })
        }
      } catch {
        return NextResponse.json({ message: 'Invalid origin header.' }, { status: 403 })
      }
    }
  }
  return NextResponse.next()
}

export const config = {
  matcher: '/api/:path*',
}
