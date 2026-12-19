// Pure payload/message helpers for the PDP landed-cost estimator.
export type PdpEstimateRequest = {
  items: { product_id: string; variant_id?: string; quantity: number }[]
  country_code: string
  postal_code?: string
}

export function pdpEstimateRequest(input: {
  productId?: string | null
  variantId?: string | null
  quantity: number
  countryCode: string
  postalCode?: string | null
}): PdpEstimateRequest | null {
  const productId = String(input.productId ?? '').trim()
  if (!productId) return null

  const countryCode = String(input.countryCode ?? 'IN').trim().toUpperCase()
  const item: { product_id: string; variant_id?: string; quantity: number } = {
    product_id: productId,
    quantity: Math.max(1, Math.floor(Number(input.quantity) || 1)),
  }
  const variantId = String(input.variantId ?? '').trim()
  if (variantId) item.variant_id = variantId

  const request: PdpEstimateRequest = {
    items: [item],
    country_code: /^[A-Z]{2}$/.test(countryCode) ? countryCode : 'IN',
  }
  const postalCode = String(input.postalCode ?? '').trim()
  if (postalCode) request.postal_code = postalCode
  return request
}

export function pdpEstimateBlockedMessage(
  estimate: {
    blocked?: boolean
    message?: string | null
    shipping?: { allowed?: boolean; blocked_reason?: string | null } | null
    issues?: { reason?: string | null }[] | null
  } | null
): string | null {
  if (!estimate) return null
  if (!estimate.blocked && estimate.shipping?.allowed !== false) return null
  return (
    estimate.message?.trim() ||
    estimate.shipping?.blocked_reason?.trim() ||
    estimate.issues?.find((issue) => issue.reason?.trim())?.reason?.trim() ||
    'Delivery is unavailable for this destination.'
  )
}
