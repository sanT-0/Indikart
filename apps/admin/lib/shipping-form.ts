export type ShippingFormPayload = {
  country_code: string
  is_allowed: boolean
  shipping_fee: number
  handling_fee: number
  duty_pct: number
  tax_pct: number
  min_days: number | string
  max_days: number | string
  blocked_reason: string
}

const toPaise = (value: FormDataEntryValue | null): number | null => {
  const raw = String(value ?? '').trim()
  if (!raw) return 0
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}

const optionalNumber = (value: FormDataEntryValue | null): number | string => {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const n = Number(raw)
  return Number.isFinite(n) ? n : ''
}

export function parseShippingForm(
  form: FormData
): { ok: true; payload: ShippingFormPayload } | { ok: false; error: string } {
  const countryCode = String(form.get('country_code') ?? '').trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return { ok: false, error: 'Country code is required.' }
  }

  const shippingFee = toPaise(form.get('shipping_fee'))
  const handlingFee = toPaise(form.get('handling_fee'))
  if (shippingFee == null || handlingFee == null) {
    return { ok: false, error: 'Fees must be zero or greater.' }
  }

  const dutyPct = Number(String(form.get('duty_pct') ?? '').trim() || '0')
  const taxPct = Number(String(form.get('tax_pct') ?? '').trim() || '0')
  if (![dutyPct, taxPct].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) {
    return { ok: false, error: 'Duty and tax must be between 0 and 100.' }
  }

  const minDays = optionalNumber(form.get('min_days'))
  const maxDays = optionalNumber(form.get('max_days'))
  if (
    typeof minDays === 'number' &&
    typeof maxDays === 'number' &&
    (!Number.isInteger(minDays) || !Number.isInteger(maxDays) || minDays < 0 || maxDays < minDays)
  ) {
    return { ok: false, error: 'Delivery days must be whole numbers and max must be at least min.' }
  }

  return {
    ok: true,
    payload: {
      country_code: countryCode,
      is_allowed: form.has('is_allowed'),
      shipping_fee: shippingFee,
      handling_fee: handlingFee,
      duty_pct: dutyPct,
      tax_pct: taxPct,
      min_days: minDays,
      max_days: maxDays,
      blocked_reason: String(form.get('blocked_reason') ?? '').trim(),
    },
  }
}
