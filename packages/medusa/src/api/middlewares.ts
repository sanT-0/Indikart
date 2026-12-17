import { authenticate, defineMiddlewares } from "@medusajs/medusa"
import { adminRoleGuard } from "../lib/admin-guard"

// Payouts are operator-only; every other custom route is public store data.
// Onboarding endpoints handle auth manually (vendor actor exists but no Vendor record yet).
// The custom /admin/* routes need no entry here: the framework already authenticates
// the whole /admin namespace with a registered "user" actor (create one via seed).
export default defineMiddlewares({
  routes: [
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
