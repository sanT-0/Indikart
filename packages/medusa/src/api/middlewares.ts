import { authenticate, defineMiddlewares } from "@medusajs/medusa"

// Payouts are operator-only; every other custom route is public store data.
// Onboarding endpoints handle auth manually (vendor actor exists but no Vendor record yet).
// The custom /admin/* routes need no entry here: the framework already authenticates
// the whole /admin namespace with a registered "user" actor (create one via seed).
export default defineMiddlewares({
  routes: [
    { matcher: "/vendor/me", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/products", middlewares: [authenticate("vendor", ["bearer", "session"])] },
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
  ],
})
