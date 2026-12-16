// Shared validation for buyer/supplier trust-boundary inputs.
export function cleanText(value: unknown, max = 160): string | null {
  const text = String(value ?? "").trim()
  return text ? text.slice(0, max) : null
}

/** Uppercases an ISO country (2) or currency (3) code; null when empty, throws range otherwise. */
export function normalizeCode(value: unknown, length: 2 | 3): string | null {
  const text = cleanText(value, length + 2)?.toUpperCase() ?? null
  if (!text) return null
  if (text.length !== length || !new RegExp(`^[A-Z]{${length}}$`).test(text)) {
    throw new RangeError(`Expected a ${length}-letter code.`)
  }
  return text
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value)
}
