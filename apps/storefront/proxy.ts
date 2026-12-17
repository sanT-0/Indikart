import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Phase 8 security: CSRF origin check for storefront API mutations (checkout,
// registration, RFQ creation, order documents). Buyer session cookies are
// HttpOnly + sameSite=lax (baseline defence); a mismatched Origin header means
// a foreign site is trying to ride them. Header-less requests (curl) pass —
// they cannot carry the cookie cross-site anyway.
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
