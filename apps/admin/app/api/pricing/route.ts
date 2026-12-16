import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { postAdminPricing } from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const intent = String(form.get('intent') ?? '')
  let payload: Record<string, unknown> = { intent }
  if (intent === 'review-rule') {
    payload = {
      intent,
      rule_id: String(form.get('rule_id') ?? ''),
      action: String(form.get('decision') ?? ''),
      reason: String(form.get('reason') ?? ''),
    }
  } else if (intent === 'set-policy') {
    const policies: Record<string, unknown> = {}
    for (const key of [
      'tiers_enabled',
      'tier_max_count',
      'min_tier_qty',
      'max_discount_pct',
      'negotiated_pricing_enabled',
      'business_discount_requires_verification',
    ]) {
      if (key === 'tiers_enabled' || key === 'negotiated_pricing_enabled' || key === 'business_discount_requires_verification') {
        policies[key] = form.has(key)
      } else {
        policies[key] = String(form.get(key) ?? '')
      }
    }
    payload = { intent, policies }
  } else if (intent === 'set-vendor-policy') {
    payload = {
      intent,
      vendor_id: String(form.get('vendor_id') ?? ''),
      max_discount_pct: String(form.get('max_discount_pct') ?? ''),
      tier_max_count: String(form.get('tier_max_count') ?? ''),
      can_offer_tiers: form.has('can_offer_tiers'),
      can_offer_rfq: form.has('can_offer_rfq'),
      can_negotiate: form.has('can_negotiate'),
    }
  }

  let result: { ok?: true; error?: string }
  try {
    result = await postAdminPricing(token, payload)
  } catch {
    return NextResponse.redirect(new URL('/pricing?error=backend', req.url), 303)
  }
  if ('error' in result) {
    return NextResponse.redirect(
      new URL(`/pricing?error=${encodeURIComponent(result.error ?? 'save')}`, req.url),
      303
    )
  }
  return NextResponse.redirect(new URL('/pricing?saved=1', req.url), 303)
}
