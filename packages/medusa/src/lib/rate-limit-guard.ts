import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  bucketForPath,
  clientIp,
  memoryWindowHit,
  redisWindowHit,
  windowKey,
} from "./rate-limit"

// Express middleware applying the RATE_LIMIT_BUCKETS fixed windows. Uses the
// Redis connection Medusa's cache-redis module registers; degrades to a
// per-process memory window when Redis is unavailable so the limiter never
// takes the API down.
export function rateLimitGuard() {
  return async function limit(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
    const path = String((req as any).originalUrl ?? req.url ?? "").split("?")[0]
    const bucket = bucketForPath(path)
    if (!bucket) {
      next()
      return
    }

    const ip = clientIp(req.headers as any, (req as any).ip ?? (req as any).socket?.remoteAddress)
    const now = new Date()
    const key = windowKey(bucket, ip, now)

    try {
      const redis = (req.scope as any).resolve("cacheRedisConnection")
      const result = await redisWindowHit(redis, key, bucket, now)
      if (!result.ok) {
        res.setHeader("retry-after", String(result.retryAfterSeconds))
        res.status(429).json({ message: "Too many requests. Please slow down." })
        return
      }
      next()
      return
    } catch {
      // Redis unavailable: best-effort per-process limiting.
      const hit = memoryWindowHit(key, bucket.limit, bucket.windowSeconds, now)
      if (hit.limited) {
        res.setHeader("retry-after", String(bucket.windowSeconds))
        res.status(429).json({ message: "Too many requests. Please slow down." })
        return
      }
      next()
    }
  }
}
