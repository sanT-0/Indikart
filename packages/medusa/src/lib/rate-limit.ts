// Fixed-window rate limiting (Phase 8 security). Uses the Redis connection
// Medusa's cache-redis module already registers (`cacheRedisConnection`) with
// atomic INCR + EXPIRE. If Redis is unavailable the limiter degrades to a
// per-process in-memory window so it can never take the API down.
//
// Buckets are applied by the API middlewares; the pure parts (bucket config,
// key building, in-memory window math) are unit-tested.

export interface RateLimitBucket {
  /** Matcher prefix the bucket applies to. */
  matcher: RegExp
  name: string
  limit: number
  windowSeconds: number
}

export const RATE_LIMIT_BUCKETS: RateLimitBucket[] = [
  // Credential stuffing / brute force protection for all four actor logins.
  { matcher: /^\/auth\//, name: "auth", limit: 20, windowSeconds: 60 },
  // Checkout estimate/prepare are heavy; generous for active shoppers.
  { matcher: /^\/store\/checkout\//, name: "checkout", limit: 60, windowSeconds: 60 },
  // RFQ submission is write-heavy; generous per buyer.
  { matcher: /^\/store\/rfqs$/, name: "rfq", limit: 20, windowSeconds: 60 },
  // Provider webhooks retry on failure — stay generous.
  { matcher: /^\/webhooks\//, name: "webhook", limit: 120, windowSeconds: 60 },
]

export function bucketForPath(path: string): RateLimitBucket | null {
  for (const bucket of RATE_LIMIT_BUCKETS) {
    if (bucket.matcher.test(path)) return bucket
  }
  return null
}

// Client IP: prefer the first x-forwarded-for entry (Cloudflare sets it),
// fall back to the socket address. Trust note: behind a proxy the header is
// only as trustworthy as the proxy strips/sets it.
export function clientIp(headers: Record<string, unknown>, socketAddress?: string): string {
  const forwarded = headers["x-forwarded-for"]
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim()
  }
  if (Array.isArray(forwarded) && forwarded.length) {
    return String(forwarded[0]).split(",")[0].trim()
  }
  return socketAddress ?? "unknown"
}

export function windowKey(bucket: RateLimitBucket, ip: string, now: Date): string {
  const windowStart = Math.floor(now.getTime() / 1000 / bucket.windowSeconds)
  return `rl:${bucket.name}:${ip}:${windowStart}`
}

// In-memory fallback window (per process). Prunes expired entries lazily.
const memoryWindows = new Map<string, { count: number; expiresAt: number }>()

export function memoryWindowHit(
  key: string,
  limit: number,
  windowSeconds: number,
  now: Date
): { count: number; limited: boolean } {
  const nowMs = now.getTime()
  for (const [existing, value] of memoryWindows) {
    if (value.expiresAt <= nowMs) memoryWindows.delete(existing)
  }
  const current = memoryWindows.get(key)
  if (!current || current.expiresAt <= nowMs) {
    memoryWindows.set(key, { count: 1, expiresAt: nowMs + windowSeconds * 1000 })
    return { count: 1, limited: false }
  }
  current.count += 1
  return { count: current.count, limited: current.count > limit }
}

export interface RateLimitResult {
  ok: boolean
  remaining: number
  retryAfterSeconds: number
  backend: "redis" | "memory"
}

// Redis path: atomic INCR, EXPIRE only on first hit of the window.
export async function redisWindowHit(
  redis: { incr(key: string): Promise<number>; expire(key: string, seconds: number): Promise<unknown> },
  key: string,
  bucket: RateLimitBucket,
  now: Date
): Promise<RateLimitResult> {
  const count = await redis.incr(key)
  if (count === 1) {
    await redis.expire(key, bucket.windowSeconds)
  }
  const windowEndsAt = (Math.floor(now.getTime() / 1000 / bucket.windowSeconds) + 1) * bucket.windowSeconds * 1000
  const retryAfterSeconds = Math.max(1, Math.ceil((windowEndsAt - now.getTime()) / 1000))
  return {
    ok: count <= bucket.limit,
    remaining: Math.max(0, bucket.limit - count),
    retryAfterSeconds,
    backend: "redis",
  }
}
