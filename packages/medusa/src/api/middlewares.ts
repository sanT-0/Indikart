import { authenticate, defineMiddlewares } from "@medusajs/medusa"
import { adminRoleGuard } from "../lib/admin-guard"
import { rateLimitGuard } from "../lib/rate-limit-guard"

// Payouts are operator-only; every other custom route is public store data.
// Onboarding endpoints handle auth manually (vendor actor exists but no Vendor record yet).
// The custom /admin/* routes need no entry here: the framework already authenticates
// the whole /admin namespace with a registered "user" actor (create one via seed).
export default defineMiddlewares({
  routes: [
    // Phase 8 security: fixed-window rate limiting (Redis-backed, memory
    // fallback) runs before auth so brute-force attempts are throttled too.
    // Buckets: /auth (20/min), /store/checkout (60/min), /store/rfqs (20/min),
    // /webhooks (120/min) — see src/lib/rate-limit.ts.
    { matcher: "/auth/{*splat}", middlewares: [rateLimitGuard()] },
    { matcher: "/webhooks/{*splat}", middlewares: [rateLimitGuard()] },
    { matcher: "/store/checkout/{*splat}", middlewares: [rateLimitGuard()] },
    { matcher: "/store/rfqs", middlewares: [rateLimitGuard()] },
    // Built-in Medusa admin routes used by the ops app. Custom /admin routes
    // check the same roles inside their handlers (plus write an audit row).
    {
      matcher: "/admin/products",
      middlewares: [
        authenticate("user", ["bearer", "session"]),
        adminRoleGuard(["admin", "ops"], ["admin", "ops"]),
      ],
    },
    {
      matcher: "/admin/products/{*splat}",
      middlewares: [
        authenticate("user", ["bearer", "session"]),
        adminRoleGuard(["admin", "ops"], ["admin", "ops"]),
      ],
    },
    {
      matcher: "/admin/orders",
      middlewares: [
        authenticate("user", ["bearer", "session"]),
        adminRoleGuard(["admin", "ops", "finance", "support"], ["admin", "ops"]),
      ],
    },
    {
      matcher: "/admin/orders/{*splat}",
      middlewares: [
        authenticate("user", ["bearer", "session"]),
        adminRoleGuard(["admin", "ops", "finance", "support"], ["admin", "ops"]),
      ],
    },
    {
      matcher: "/admin/users/{*splat}",
      middlewares: [
        authenticate("user", ["bearer", "session"]),
        adminRoleGuard(["admin"], ["admin"]),
      ],
    },
    {
      matcher: "/admin/invites/{*splat}",
      middlewares: [
        authenticate("user", ["bearer", "session"]),
        adminRoleGuard(["admin"], ["admin"]),
      ],
    },
    { matcher: "/vendor/me", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    {
      matcher: "/store/account/{*splat}",
      middlewares: [authenticate("customer", ["bearer", "session"])],
    },
    {
      matcher: "/store/rfqs",
      middlewares: [authenticate("customer", ["bearer", "session"])],
    },
    {
      // Phase 8: buyer reviews + support tickets need the customer actor.
      matcher: "/store/reviews",
      middlewares: [authenticate("customer", ["bearer", "session"])],
    },
    {
      matcher: "/store/tickets",
      middlewares: [authenticate("customer", ["bearer", "session"])],
    },
    {
      matcher: "/store/tickets/{*splat}",
      middlewares: [authenticate("customer", ["bearer", "session"])],
    },
    {
      matcher: "/vendor/rfqs",
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      matcher: "/vendor/rfqs/{*splat}",
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      matcher: "/store/checkout/{*splat}",
      middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true })],
    },
    {
      matcher: "/supplier/purchase-orders/{*splat}",
      bodyParser: { sizeLimit: "8mb" },
      middlewares: [authenticate("supplier", ["bearer", "session"])],
    },
    {
      matcher: "/supplier/{*splat}",
      middlewares: [authenticate("supplier", ["bearer", "session"])],
    },
    {
      matcher: "/admin/purchase-orders/{*splat}",
      bodyParser: { sizeLimit: "8mb" },
    },
    {
      matcher: "/vendor/products",
      bodyParser: { sizeLimit: "8mb" },
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      matcher: "/vendor/products/{*splat}",
      // Base64 compliance document uploads exceed the default 100 KB JSON limit.
      bodyParser: { sizeLimit: "8mb" },
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      // Base64 compliance document uploads exceed the default 100 KB JSON limit.
      matcher: "/vendor/applications/kyc",
      bodyParser: { sizeLimit: "8mb" },
    },
    {
      matcher: "/vendor/tickets",
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      matcher: "/vendor/notifications",
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    { matcher: "/vendor/price-rules", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/catalogue", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    {
      matcher: "/vendor/orders/{*splat}",
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      matcher: "/vendor/uploads",
      // Base64 image payloads exceed the default 100 KB JSON limit.
      bodyParser: { sizeLimit: "8mb" },
      middlewares: [authenticate("vendor", ["bearer", "session"])],
    },
    {
      // Payment provider webhooks are public; the route verifies the provider
      // signature itself. preserveRawBody keeps req.rawBody for HMAC checks.
      matcher: "/webhooks/payments/{*splat}",
      bodyParser: { preserveRawBody: true, sizeLimit: "1mb" },
    },
  ],
})
