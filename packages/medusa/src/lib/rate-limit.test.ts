import assert from "node:assert/strict"
import test from "node:test"
import {
  bucketForPath,
  clientIp,
  memoryWindowHit,
  redisWindowHit,
  windowKey,
  RATE_LIMIT_BUCKETS,
} from "./rate-limit.ts"

test("bucketForPath maps the protected prefixes and ignores the rest", () => {
  assert.equal(bucketForPath("/auth/user/emailpass")?.name, "auth")
  assert.equal(bucketForPath("/store/checkout/estimate")?.name, "checkout")
  assert.equal(bucketForPath("/store/rfqs")?.name, "rfq")
  assert.equal(bucketForPath("/webhooks/payments/stripe")?.name, "webhook")
  assert.equal(bucketForPath("/store/catalog"), null)
  assert.equal(bucketForPath("/admin/orders"), null)
  // /store/rfqs must not catch the buyer's list route under /store/account.
  assert.equal(bucketForPath("/store/account/rfqs"), null)
})

test("every bucket has a sane limit and window", () => {
  for (const bucket of RATE_LIMIT_BUCKETS) {
    assert.ok(bucket.limit > 0 && bucket.limit <= 500)
    assert.ok(bucket.windowSeconds >= 10 && bucket.windowSeconds <= 3600)
  }
})

test("clientIp prefers the first x-forwarded-for entry", () => {
  assert.equal(clientIp({ "x-forwarded-for": "203.0.113.7, 70.41.3.18" }, "10.0.0.1"), "203.0.113.7")
  assert.equal(clientIp({ "x-forwarded-for": ["198.51.100.2:443"] }, "10.0.0.1"), "198.51.100.2:443")
  assert.equal(clientIp({}, "10.0.0.1"), "10.0.0.1")
  assert.equal(clientIp({}, undefined), "unknown")
})

test("windowKey rolls over with the fixed window", () => {
  const bucket = RATE_LIMIT_BUCKETS.find((b) => b.name === "auth")!
  const at = new Date(Date.UTC(2026, 0, 1, 12, 0, 30))
  const key = windowKey(bucket, "1.2.3.4", at)
  assert.match(key, /^rl:auth:1\.2\.3\.4:\d+$/)
  const nextWindow = windowKey(bucket, "1.2.3.4", new Date(at.getTime() + 60_000))
  assert.notEqual(key, nextWindow)
  const sameWindow = windowKey(bucket, "1.2.3.4", new Date(at.getTime() + 10_000))
  assert.equal(key, sameWindow)
})

test("memory window counts up and limits past the threshold", () => {
  const now = new Date()
  const key = `rl:test:mem:${Date.now()}`
  for (let i = 1; i <= 3; i++) {
    const hit = memoryWindowHit(key, 3, 60, now)
    assert.equal(hit.count, i)
    assert.equal(hit.limited, i > 3)
  }
  const over = memoryWindowHit(key, 3, 60, now)
  assert.equal(over.limited, true)
})

test("redis window uses INCR and only sets expiry on first hit", async () => {
  const bucket = RATE_LIMIT_BUCKETS.find((b) => b.name === "checkout")!
  const calls: string[] = []
  let count = 0
  const fakeRedis = {
    async incr(key: string) {
      calls.push(`incr:${key}`)
      return ++count
    },
    async expire(key: string, seconds: number) {
      calls.push(`expire:${key}:${seconds}`)
    },
  }
  const now = new Date()
  const first = await redisWindowHit(fakeRedis, "rl:checkout:9.9.9.9:1", bucket, now)
  assert.equal(first.ok, true)
  assert.equal(first.remaining, bucket.limit - 1)
  assert.equal(first.backend, "redis")
  assert.equal(calls.filter((c) => c.startsWith("expire")).length, 1, "expiry set once")

  count = bucket.limit + 5
  const blocked = await redisWindowHit(fakeRedis, "rl:checkout:9.9.9.9:2", bucket, now)
  assert.equal(blocked.ok, false)
  assert.equal(blocked.remaining, 0)
  assert.ok(blocked.retryAfterSeconds >= 1 && blocked.retryAfterSeconds <= bucket.windowSeconds)
})
