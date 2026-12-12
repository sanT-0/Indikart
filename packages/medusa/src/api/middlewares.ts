import { authenticate, defineMiddlewares } from "@medusajs/medusa"

// Payouts are operator-only; every other custom route is public store data.
// Onboarding endpoints handle auth manually (vendor actor exists but no Vendor record yet).
// Admin routes use the "user" actor (same as storefront) since Medusa v2 doesn't have a separate admin actor.
// allowUnregistered: true allows users without an actor_id (newly registered) to access admin routes.
export default defineMiddlewares({
  routes: [
    { matcher: "/vendor/me", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/admin/dashboard", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
    { matcher: "/admin/orders", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
    { matcher: "/admin/orders/*", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
    { matcher: "/admin/vendors", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
    { matcher: "/admin/vendors/*", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
    { matcher: "/admin/payouts", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
    { matcher: "/admin/payouts/*", middlewares: [authenticate("user", ["bearer", "session"], { allowUnregistered: true })] },
  ],
})
