# Indikartz — Testing Report

Updated 2026-12-22. Covers automated unit tests plus live smoke checks run
against `npm run dev:all` (docker Postgres 5432, Redis 6379, Meilisearch 7700;
backend 9000, storefront 3000, vendor 3100, admin 3200, supplier 3300).

## Automated tests

Run: `npm test` (all workspaces) | `npm test --workspace=<name>` | `npm run lint`

| Check | Scope | Result |
|---|---|---|
| Unit tests | 174 across 3 workspaces | 174 pass / 0 fail |
| Typecheck | `npm run typecheck` (all workspaces) | clean |
| Lint | `npm run lint` (ESLint flat config, whole monorepo) | 0 errors, 9 advisory warnings |

| Workspace | Tests | Pass | Fail | Files |
|-----------|-------|------|------|-------|
| @indikart/medusa | 140 | 140 | 0 | src/lib/*.test.ts |
| @indikart/admin | 10 | 10 | 0 | lib/*.test.ts |
| @indikart/storefront | 24 | 24 | 0 | lib/*.test.ts |
| **Total** | **174** | **174** | **0** | |

Backend coverage by domain: account-rules, business-models (incl. payment/refund
status + Stripe-deferral helpers), catalog-pricing, checkout-estimate,
private-docs, rfq-rules, shipment-rules, shipment-events, export-operations,
invoice-format, order-pricing, order-documents (account + business profiles),
supplier PO rules, PDP products, shipping estimate, admin export-ops/shipping
forms, private docs, rate limiting, payment providers (incl. multi-`v1` Stripe
signature tolerance, Razorpay event-id header, refund status normalization),
payment checkout/webhook routes (stubbed scope: captured-payment guard, duplicate
claim, failed-event reclaim, partial refund accumulation, failed refunds),
notification centre (filter builder, one query per type, row shaping), email
templates, report CSV, support tickets, reviews, finance reconciliation (clean
books, payment/refund drift, payout math with tied/applied clawbacks, ledger
lifecycle/orphans, pending adjustments, unmatched webhooks, admin/finance route
guards), payment-status sync helper and payout-run clawback application.

Phase 8 scenario suite (`phase8-scenarios.test.ts`, stubbed Medusa scope, no
database): Scenario A GB landed fees + GBP display total, Scenario B US
multi-line cart + USD conversion, Scenario C business tier pricing + RFQ
routing + verified-business buyer type, Scenario D quote acceptance gates
(owner, converted RFQ, expiry, empty quote, failed order workflow), Scenario E
payout run commission/TDS split + merchant-exporter exclusion + payout role
isolation, Scenario F model lock idempotency + reason-gated audited model change
+ merchant margin recompute, Scenario G blocked non-export and unverified
destinations. Role isolation (`admin-rbac.test.ts`): role fallback to support,
401/403 on admin guards, read-vs-write guard, unknown role blocked; admin UI
matrix (`apps/admin/lib/rbac.test.ts`): ops/finance/support area access and
admin-only settings/audit.

404 page helpers (`lib/not-found.test.ts` + `lib/i18n-not-found.test.ts`):
`pickFeaturedProducts` (one product per category when available, limit),
`filterProductSuggestions` (case-insensitive match over title/category/vendor/
origin, empty query yields nothing, limit), `registerPoke` (4 rapid pokes within
2.4s → dizzy + streak reset, slow/stale pokes stay friendly), and the
`notFound.*` locale parity/non-empty check across all seven dictionaries.

Storefront i18n suite (`lib/i18n-pages.test.ts` + `lib/rich-text.test.ts`):
every locale ships the same eight pages, section count, paragraph/item/QA
block counts and label presence as English (missing or extra blocks fail),
no translated string is empty, every `[[label|/path]]` link markup is balanced
and points at an internal path or `mailto:`; plus the rich-text parser cases
(plain text, one link, two links, unbalanced markup, empty string).

File-storage suite (`packages/medusa/src/lib/file-storage.test.ts`): local
provider when R2 is unset, local fallback + missing-variable names when R2 is
half-configured, S3 provider mapping (bucket, region `auto`, R2 endpoint,
derived public base URL, `acl: false`) when all four `R2_*` variables are set,
`R2_PUBLIC_URL` override, and no access key or secret in the reported status.

Razorpay suite (`payment-providers.test.ts` + `payment-routes.test.ts` +
`business-models.test.ts` + storefront `store-client.test.ts`): live driver
configured only when both key id and secret are set, Orders/Refunds REST
request shape + Basic auth + status mapping (mocked `fetch`), Checkout handler
HMAC `${order_id}|${payment_id}` accept/reject, `POST /store/checkout/razorpay`
creation + placeholder cleanup + keyless 400, `POST /store/checkout/razorpay/verify`
bad-signature 400, single capture, idempotent duplicate, `payment.captured`
webhook matching the order id then storing the payment id, Razorpay checkout
awaiting-payment deferral + payable provider, and storefront proxy helpers.

Reviews and tickets route suite (`reviews-tickets-routes.test.ts`, stubbed
in-memory Medusa services): review ownership + rating validation + delivery and
duplicate gates, pending stays off the public PDP, ops/admin-only moderation
queue and audited publish, public customer-email masking and aggregate;
buyer ticket auth + ownership + foreign-order rejection, TCK-YYYY-NNNN number
allocation, operator reply → answered with assignee/audit, buyer reply →
open, status validation, closed-ticket reply 409; vendor ticket identity from
vendor login email and cross-vendor/cross-requester isolation.

## Test conventions

- Pure validation/lib modules are unit-tested with `node:test` + `node:assert`.
- Payment checkout/webhook routes, reviews/tickets routes, the admin
  reconciliation route, and the Phase 8 admin payout/model and RFQ acceptance
  paths are covered by `payment-routes.test.ts`,
  `reviews-tickets-routes.test.ts`, `reconciliation-route.test.ts` and
  `phase8-scenarios.test.ts` using a stubbed Medusa scope and a `ts-node` CJS
  bridge; other route handlers are verified through live HTTP smoke scripts
  rather than framework route test harnesses, because Medusa 2.23.2 route
  testing requires a full container bootstrap.
- Tests run under `node --experimental-strip-types`; TS typechecking is a
  separate gate (`npm run typecheck`, all workspaces clean).

## Live smoke checks (against running dev servers)

| Script | What it verifies | Result |
|--------|------------------|--------|
| /tmp/opencode/phase6-item4-smoke.cjs | Compliance destination gating, admin verify/set_country/update_compliance, private KYC base64 upload, vendor bearer stream, signed no-auth links, link tamper rejection, admin doc stream + review, admin vendor KYC status, product compliance doc download, admin UI /compliance + /vendors render | PASSED (10 assertions) |
| /tmp/opencode/phase6-dispatch-feed-smoke.cjs | Supplier PO confirm → admin dispatch → in_transit feed events on every shipment + order_status_history row + synced supplier_cost expense; admin order detail + buyer tracking surface events; fixture cleaned up with DB counts restored | PASSED |
| /tmp/opencode/phase7-smoke.cjs | Signed Stripe/Razorpay webhooks → captured/failed, duplicate event idempotency, tampered/missing/wrong-secret signatures → 400, ignored event types ledgered, admin payments list + retry matrix (manual captured, stub 400, captured 409), provider refund refs + refund email, notification dispatch via log mailer (dispatched counts, failed retry → sent, sent retry → 409), E2E checkout order #12 → payment record + order.confirmed email, storefront registration → buyer.registered queued, admin /payments + /notifications render | PASSED |
| Notification centres live check | Buyer `GET /store/account/notifications` returns 7 rows for `business1@indikart.test` and renders `/account/notifications`; vendor1 returns 10 rows and renders `/notifications`; supplier1 returns 1 row and renders `/notifications`; unauth vendor/supplier 401, unauth store 401; new unit tests 2/2 | PASSED |
| Review-fix live check | `/store/order-status` returns `order.payable=true` for unpaid Stripe order #17 and `false` for paid/refunded #18/#19; `/admin/settings/integrations` admin 200 / finance 403 with live Meilisearch/R2/Sentry booleans and no secret values; admin `/login` 200 | PASSED |
| Review-fix Stripe order replay | Order #20: merged cart metadata has `indikartz_checkout` + `payment_method: stripe` copied to order; pre-capture outbox empty; Stripe start 201 + resume 200 reuse same intent/record; signed capture webhook 200, duplicate 200 `duplicate:true` (1 event row); post-capture outbox `payment.confirmed`, `order.confirmed`, `order.vendor_action_required` once; payment record `captured`; #20 `order.payable=false`; #17 order page renders Pay now | PASSED |
| /tmp/opencode/phase8-reviews-tickets-smoke.cjs | Rate limit (20 allowed → 429; checkout unaffected), CSRF (same-origin OK, evil origin 403, header-less OK), CSV reports (5 datasets + bad dataset 400), ticket lifecycle (foreign order 400, validation, create TCK-YYYY-NNNN, admin reply → answered, buyer reply → open, close → reply 409, other buyer 404, vendor ticket visible in admin queue), full review E2E (registered buyer → cart → order → vendor accept+deliver → pre-delivery 409 → submit pending → rating 400 → duplicate 409 → foreign order 404 → admin publish → public feed count 1 / avg 5 / masked buyer label / no email leak), RBAC (finance 403 on reviews+tickets, support tickets-only) | PASSED |
| Finance reconciliation live check | `GET /admin/reconciliation` → finance 200 with report, support 403, anonymous 401; admin `/reports` renders the Finance reconciliation section with summary metrics, issues, pending clawback and unmatched webhooks; report surfaces legacy demo drift (order #1 duplicate smoke payment captures, refund ledger/adjustment mismatch) as intended | PASSED |

Smoke fixtures are removed from the DB after each run; E2E orders (e.g.
#12 `order_01MA2BAGMER20A22M7EJ2T5SVQ`) are kept as demo evidence.

## Manual verification checklist (live, dev)

- Backend `/health` → 200; Next apps `/login` → 200; `/health` → 404 (expected).
- Admin login `admin@indikart.test` / `supersecret`; roles admin/ops/finance/support.
- Vendor logins `vendor1..10@indikart.test` / `Indikart@123`.
- Buyer `buyer1@indikart.test` / `Buyer@123`; supplier `supplier1@indikart.test` / `Supplier@123`.
- Demo order #10 = `order_01M9ZYYVDK40SFXJM1RGG4WHEM` (merchant-exporter evidence, PO `PO/2026-27/000001`).

## Known limitations

- Payment checkout/webhook, reviews/tickets, admin reconciliation, admin
  payout/model and RFQ acceptance route handlers have automated route-level
  tests; other route handlers rely on the live smoke scripts above (and
  endpoint-specific live checks).
- CI workflow `.github/workflows/ci.yml` runs tests, typecheck, lint and the
  four Next.js builds on push/pull request; it stays inactive until the repo has
  a GitHub remote.
- ESLint (flat config, `eslint.config.mjs`) covers the whole monorepo:
  0 errors, 9 advisory warnings (`react-hooks/set-state-in-effect` in nine
  storefront components — the React Compiler rule flags synchronous state
  updates in data-loading effects; left as warnings because rewriting those
  screens would change runtime behaviour). Run with `npm run lint`.
- Load/performance testing not yet performed.
- `medusa build` for the backend admin-bundler fails on an upstream optional
  peer (`@medusajs/admin-sdk`); unrelated to project code. Frontend apps build
  clean.
