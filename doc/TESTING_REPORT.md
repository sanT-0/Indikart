# Indikartz — Testing Report

Generated 2026-12-17. Covers automated unit tests plus live smoke checks run
against `npm run dev:all` (docker Postgres 5432, Redis 6379, Meilisearch 7700;
backend 9000, storefront 3000, vendor 3100, admin 3200, supplier 3300).

## Automated tests

Run: `npm test` (all workspaces) | `npm test --workspace=<name>`

| Workspace | Tests | Pass | Fail | Files |
|-----------|-------|------|------|-------|
| @indikart/medusa | 85 | 85 | 0 | src/lib/*.test.ts |
| @indikart/admin | 5 | 5 | 0 | lib/*.test.ts |
| @indikart/storefront | 7 | 7 | 0 | lib/*.test.ts |
| **Total** | **97** | **97** | **0** | |

Backend coverage by domain: account-rules, business-models, catalog-pricing,
checkout-estimate, private-docs, rfq-rules, shipment-rules, shipment-events,
export-operations, invoice-format, order-pricing, order-documents (account +
business profiles), supplier PO rules, PDP products, shipping estimate (2 new),
admin export-ops/shipping forms (5 new), private docs (6), rate limiting (6),
payment providers (8), email templates (6), report CSV (8), support tickets (3),
reviews (3).

## Test conventions

- Pure validation/lib modules are unit-tested with `node:test` + `node:assert`.
- Route handlers are verified through live HTTP smoke scripts (see below) rather
  than framework route test harnesses, because Medusa 2.23.2 route testing
  requires a full container bootstrap.
- Tests run under `node --experimental-strip-types`; TS typechecking is a
  separate gate (`npm run typecheck`, all workspaces clean).

## Live smoke checks (against running dev servers)

| Script | What it verifies | Result |
|--------|------------------|--------|
| /tmp/opencode/phase6-item4-smoke.cjs | Compliance destination gating, admin verify/set_country/update_compliance, private KYC base64 upload, vendor bearer stream, signed no-auth links, link tamper rejection, admin doc stream + review, admin vendor KYC status, product compliance doc download, admin UI /compliance + /vendors render | PASSED (10 assertions) |
| /tmp/opencode/phase6-dispatch-feed-smoke.cjs | Supplier PO confirm → admin dispatch → in_transit feed events on every shipment + order_status_history row + synced supplier_cost expense; admin order detail + buyer tracking surface events; fixture cleaned up with DB counts restored | PASSED |
| /tmp/opencode/phase7-smoke.cjs | Signed Stripe/Razorpay webhooks → captured/failed, duplicate event idempotency, tampered/missing/wrong-secret signatures → 400, ignored event types ledgered, admin payments list + retry matrix (manual captured, stub 400, captured 409), provider refund refs + refund email, notification dispatch via log mailer (dispatched counts, failed retry → sent, sent retry → 409), E2E checkout order #12 → payment record + order.confirmed email, storefront registration → buyer.registered queued, admin /payments + /notifications render | PASSED |
| /tmp/opencode/phase8-reviews-tickets-smoke.cjs | Rate limit (20 allowed → 429; checkout unaffected), CSRF (same-origin OK, evil origin 403, header-less OK), CSV reports (5 datasets + bad dataset 400), ticket lifecycle (foreign order 400, validation, create TCK-YYYY-NNNN, admin reply → answered, buyer reply → open, close → reply 409, other buyer 404, vendor ticket visible in admin queue), full review E2E (registered buyer → cart → order → vendor accept+deliver → pre-delivery 409 → submit pending → rating 400 → duplicate 409 → foreign order 404 → admin publish → public feed count 1 / avg 5 / masked buyer label / no email leak), RBAC (finance 403 on reviews+tickets, support tickets-only) | PASSED |

Smoke fixtures are removed from the DB after each run; E2E orders (e.g.
#12 `order_01MA2BAGMER20A22M7EJ2T5SVQ`) are kept as demo evidence.

## Manual verification checklist (live, dev)

- Backend `/health` → 200; Next apps `/login` → 200; `/health` → 404 (expected).
- Admin login `admin@indikart.test` / `supersecret`; roles admin/ops/finance/support.
- Vendor logins `vendor1..10@indikart.test` / `Indikart@123`.
- Buyer `buyer1@indikart.test` / `Buyer@123`; supplier `supplier1@indikart.test` / `Supplier@123`.
- Demo order #10 = `order_01M9ZYYVDK40SFXJM1RGG4WHEM` (merchant-exporter evidence, PO `PO/2026-27/000001`).

## Known limitations

- Route handlers are not covered by the automated unit suite; regression relies
  on the live smoke scripts above. Add route-level tests when Medusa 2.23 test
  utilities mature.
- CI/ESLint are not yet wired (blocked on owner's GitHub remote decision).
- Load/performance testing not yet performed.
- `medusa build` for the backend admin-bundler fails on an upstream optional
  peer (`@medusajs/admin-sdk`); unrelated to project code. Frontend apps build
  clean.
