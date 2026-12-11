import { authenticate, defineMiddlewares } from "@medusajs/medusa"

// Payouts are operator-only; every other custom route is public store data.
// Vendor onboarding routes require vendor auth except register.
export default defineMiddlewares({
  routes: [
    { matcher: "/vendor/me", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/applications/me", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/applications/business-details", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/applications/kyc-upload-url", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/applications/kyc", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/applications/payout-setup", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/vendor/applications/agreement", middlewares: [authenticate("vendor", ["bearer", "session"])] },
    { matcher: "/admin/payouts", middlewares: [authenticate("admin", ["bearer", "session"])] },
    { matcher: "/admin/payouts/*", middlewares: [authenticate("admin", ["bearer", "session"])] },
  ],
})
