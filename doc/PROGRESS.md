# PROGRESS

Last updated: 2026-12-16

Legend: ✅ done · 🟡 partial · ⬜ not started

---

## Phase A — Planning & Spec (complete)

| Item | Status | File |
|------|--------|------|
| Vision, model, scope, metrics | ✅ | `PROJECT_OVERVIEW.md` |
| Legal / licenses / timelines | ✅ | `LEGAL_COMPLIANCE.md` |
| Stack + data models + integrations | ✅ | `TECHNICAL_ARCHITECTURE.md` |
| Feature spec (buyer, vendor, admin, shipping, payments, compliance, SEO) | ✅ | `FEATURE_SPEC.md` |
| Vendor onboarding spec | ✅ | `VENDOR_ONBOARDING.md` |
| Shipping / logistics spec | ✅ | `SHIPPING_LOGISTICS.md` |
| Payment gateway spec | ✅ | `PAYMENT_GATEWAYS.md` |
| Customs / export compliance spec | ✅ | `CUSTOMS_COMPLIANCE.md` |
| UI/UX + design system plan | ✅ | `UI_UX_PLAN.md` |
| SEO & content strategy | ✅ | `SEO_CONTENT_STRATEGY.md` |
| Deployment & infrastructure | ✅ | `DEPLOYMENT_INFRASTRUCTURE.md` |
| Solo build sprint plan (28 weeks) | ✅ | `SOLO_SPRINT_PLAN.md` |
| Agent working rules | ✅ | `AGENT.md` |
| Brand renamed to **Indikart** across all docs | ✅ | all `*.md` |

> `AGENCY_BRIEF.md` and `DEVELOPMENT_ROADMAP.md` are retained as reference only — the project is built in-house. `SOLO_SPRINT_PLAN.md` supersedes the agency roadmap.

---

## Phase B — Repo Foundation (in progress)

| Item | Status | Notes |
|------|--------|-------|
| Root `package.json` (npm workspaces) | ✅ | `apps/*`, `packages/*` |
| `.gitignore`, `.env.example` | ✅ | secrets stay out of git |
| `packages/config` (Tailwind, TS, Prettier) | ✅ | design tokens in `tailwind.config.ts`; ESLint deferred (see below) |
| `packages/ui` shared components | 🟡 | Button, Input, Label, Card, Badge, Skeleton + `cn`/format helpers |
| Storybook | ⬜ | dropped from first pass; add when component count justifies it |
| `apps/storefront` (Next.js 16 + React 19) | ✅ | home, `/products` grid + category filter + text search, `/products/[handle]` PDP, `/cart`, `/checkout`, header/footer, dual price from one FX+uplift rule, security headers, sitemap/robots, `lib/products.test.ts`. Catalog reads the live backend (`lib/catalog.ts` → `/store/catalog`), falling back to the bundled sample catalog. Cart is a real Medusa cart (`lib/store-client.ts`): add/update/remove sync to the backend and `/checkout` places an order with the built-in manual payment provider. i18n: 7 locales (`en`, `hi`, `ta`, `ar` RTL, `fr`, `de`, `es`), cookie-driven `<html lang/dir>`, header/footer/hero/catalog/PDP/cart/checkout/order pages translated; product data stays in English. Cookie-driven layout means routes render dynamically rather than via ISR. |
| ESLint runnable across workspaces | ⬜ | no shared config or deps yet; deferred — typecheck is the guard for now |
| `apps/vendor` (Next.js 16 vendor portal, port 3100) | ✅ | Email/password login against Medusa's built-in auth (`/auth/vendor/emailpass`, actor type `vendor`), HttpOnly session cookie. Pages: dashboard stats + recent orders, `/products`, `/orders`, `/payouts`, `/settings` (business/KYC/bank). Data comes from authenticated `/vendor/me` in one request; every vendor sees only their own products and order lines. Seeded logins: `vendor1@indikart.test` … `vendor10@indikart.test` / `Indikart@123` (dev only). |
| Vendor onboarding API (`/vendor/applications/*`) | ✅ | Full 7-step flow: register → business details (PAN/GSTIN validation, GSP mock) → KYC upload (4 docs: GST cert, PAN, cancelled cheque, signatory ID, auto-advances to compliance_check) → payout setup (RazorpayX penny drop mock) → agreement (creates Vendor record, links auth_identity, sets commission rate by category). |
| `apps/admin` (ops dashboard) | ✅ | Next.js 16, port 3200. Email/password login against Medusa's built-in `user` actor (`/auth/user/emailpass`), HttpOnly session cookie. Roles live on `user.metadata.role` — `admin`, `ops`, `finance`, `support`; the nav and pages are gated in the app and every custom admin route returns 403 for a role that lacks access. Pages: overview stats + recent orders/vendors + pending payouts, `/orders`, `/products` (moderation queue: approve/unpublish vendor drafts), `/vendors`, `/payouts`, `/content`, `/reports`, `/settings`, `/audit` (append-only operator action log). Data comes from authenticated `/admin/dashboard`, `/admin/orders`, `/admin/vendors`, `/admin/payouts`, `/admin/me` and `/admin/audit` plus Medusa's built-in `/admin/products`. Vendor product submissions are created as drafts and only appear in the storefront once approved here. Seeded logins: `admin@indikart.test`, `ops@`, `finance@`, `support@` / `supersecret` (dev only). |
| `packages/medusa` (backend) | ✅ | custom modules: vendor, export-compliance, shipping, payout, product-extension; Redis cache/event-bus/workflow-engine/locking; local file provider. `db:generate` + `db:migrate` run clean → 25 custom tables plus product↔vendor and product↔compliance link tables. Store routes `/store/catalog` (storefront-shaped, sales-channel scoped, vendor fields whitelisted), `/store/vendors`, `/store/products/:id/{export,domestic}-compliance`; vendor routes `/vendor/me`, `POST /vendor/products`, `POST /vendor/uploads` (base64 image → file provider) and `POST /vendor/orders/:id/shipment` (all require `authenticate("vendor")`); admin routes `/admin/dashboard`, `/admin/orders`, `/admin/vendors`, `/admin/payouts` (framework admin auth, registered `user` actor). `npm run db:seed` creates 2 regions, 1 sales channel, publishable key, 10 products + 10 vendors with metadata, links and compliance rows, a default shipping profile, an India service zone with a flat shipping option, and links the stock location to the sales channel and manual fulfillment/payment providers. Models live under `src/modules/<name>/models/entities.ts`. |
| Docker Compose (Postgres, Redis, Meilisearch) | ✅ | `docker-compose.yml` at repo root |
| CI (lint + typecheck on PR) | ⬜ | |
| Git commit / push | ⬜ | owner commits; agents must not |

---

## Phase C — Product Build (not started)

| Sprint (see `SOLO_SPRINT_PLAN.md`) | Scope | Status |
|-----------------------------------|-------|--------|
| Sprint 1 (wk 3-4) | Catalog, HS codes, Meilisearch, admin CRUD | ⬜ |
| Sprint 2 (wk 5-6) | Storefront: home, PLP, PDP, cart, i18n EN/HI | ⬜ |
| Sprint 3 (wk 7-8) | Checkout, Stripe + Razorpay + COD (test mode) | ⬜ |
| Sprint 4 (wk 9-10) | Vendor onboarding, KYC, product creator | ⬜ |
| Sprint 5 (wk 11-12) | Shiprocket rates, labels, tracking | ⬜ |
| Sprint 6 (wk 13-14) | Commercial invoice, packing list, HS validation | ⬜ |
| Sprint 7 (wk 15-16) | RazorpayX payouts, TDS, admin dashboard | ⬜ |
| Sprint 8 (wk 17-18) | GST invoices, regional languages, PWA | ⬜ |
| Sprint 9 (wk 19-20) | Load test, security audit, SOPs | ⬜ |
| Sprint 10 (wk 21-22) | Soft launch: 5 vendors, 20 real orders | ⬜ |
| Sprint 11 (wk 23-24) | Fixes, SEO, analytics, support | ⬜ |
| Sprint 12 (wk 25-26) | Production launch | ⬜ |

---

## Phase D — Legal / Accounts (owner-side, blocking launch)

| Item | Status | Blocks |
|------|--------|--------|
| Pvt Ltd incorporation | ⬜ | Stripe, IEC, bank |
| PAN / TAN | ⬜ | TDS on vendor payouts |
| GST (regular, not composition) | ⬜ | all invoices |
| IEC | ⬜ | any export shipment |
| AD Code + current account | ⬜ | receiving foreign currency |
| RCMC (category dependent) | ⬜ | category-specific sales |
| Stripe live account | ⬜ | global checkout |
| Razorpay + RazorpayX live | ⬜ | India checkout, payouts |
| Shiprocket / ClickPost live | ⬜ | labels + tracking |
| Domain purchase (`indikart.store`, `.in`, `.global`) | ⬜ | public launch |

Full detail: `LEGAL_COMPLIANCE.md`.

---

## Open Questions

- Final domain set and registrar.
- Medusa v2 production readiness for the multi-vendor module — confirm before Sprint 4.
20. ~~Order paperwork PDFs~~ ✅ `GET /admin/orders/:id/documents?kind=auto|gst|commercial|packing` (any operator role) and the buyer's `GET /store/order-status/:id/documents?email=` return a generated PDF (pdfkit; assembly in `src/lib/order-documents.ts`, pure helpers in `src/lib/invoice-format.ts`, layout in `src/lib/invoice-pdf.ts`). `auto` picks a GST tax invoice for IN + INR orders, a commercial invoice otherwise. GST lines use the product's domestic HSN and GST rate, treat prices as GST-inclusive, split CGST/SGST when buyer and seller state match, else IGST; products without a rate stay at 0%. Shipping/discount differences become one adjustment line so the invoice total equals the order total. Seller identity comes from `SELLER_*`, `EXPORT_INCOTERMS`, `EXPORT_PORT_OF_LOADING`; a missing GSTIN or IEC stamps the PDF DRAFT. Admin `/orders` has Invoice + Packing list links per row, proxied through `/api/orders/documents` so the token stays server-side; the storefront order page offers the buyer an invoice download via `/api/order-documents`. Verified: 200 PDFs for all four kinds, wrong buyer email → 404, both proxies stream the same file.

- Meilisearch in Medusa v2: no official `search-meilisearch` module in 2.23.2 (only `search-postgres`). Decide between a community module and indexing products from the app before Sprint 1.
- Whether Storybook is needed at all, or component previews inside the storefront are enough.
- Legal entity state (registered office) and bank choice for AD Code speed.

---

## Security

| Item | Status | Notes |
|------|--------|-------|
| Next 16.5.1 + React 19.3.1 | ✅ | Next 14 critical advisory cleared. `@indikart/ui` peer range allows React 18 or 19. |
| Security headers | ✅ | CSP, HSTS, X-Frame-Options, nosniff, referrer and permissions policies in `next.config.mjs`. Tighten CSP with nonces when auth or server actions land. |

`npm audit` reports 63 advisories (61 moderate, 2 high) and **0 critical** — running the same audit from the repo root or `packages/medusa` gives the same result. The high ones are `dompurify` and `tar`, pulled in by Medusa's admin/build tooling rather than the buyer-facing API, and the moderate set is almost entirely transitive Medusa dev tooling. `npm audit fix --force` would downgrade/break Medusa, so leave them and re-check before deploying the backend publicly.

---

## Immediate Next Task

1. ~~Run `docker compose up -d`~~ ✅ Postgres 5432, Redis 6379, Meilisearch 7700 running.
2. ~~Run `cd packages/medusa && npm run db:migrate`~~ ✅ 24 custom tables + 3 link tables created.
3. ~~Add `src/api` store routes, `src/links` and a seed script~~ ✅ `/store/catalog`, `/store/vendors`, compliance routes, `/admin/payouts`, `npm run db:seed`.
4. ~~Point the storefront at the backend~~ ✅ `lib/catalog.ts` fetches `/store/catalog` with ISR; `.env.local` holds the publishable key; sample catalog is the offline fallback. Proved end-to-end by changing a product title in Postgres and seeing it on the PDP and in search.
5. ~~Move the cart to Medusa and add checkout~~ ✅ `lib/store-client.ts` creates a real cart, syncs add/update/remove, and `/checkout` places an order through the built-in manual payment provider. Verified: cart → line item → address → shipping → payment session → order saved in Postgres.
6. ~~Vendor onboarding API~~ ✅ 7-step flow: register → business details (PAN/GSTIN validation, GSP mock) → KYC upload (4 docs) → payout setup (penny drop) → agreement (creates Vendor record, links auth_identity, sets commission rate by category). Vendor portal (`apps/vendor`) consumes it.
7. ~~Build `apps/admin`~~ ✅ ops dashboard on port 3200 (`admin@indikart.test` / `supersecret`), backed by `/admin/dashboard`, `/admin/orders`, `/admin/vendors`, `/admin/payouts`; admin user is created by `npm run db:seed`.
8. Replace the manual payment provider with Stripe (export) and Razorpay + COD (India), then add webhooks.
9. ~~Product creator wizard in vendor portal~~ ✅ `/products/new` 4-step wizard (details → pricing → compliance → review) posting to `POST /vendor/products`, which creates a `draft` product, vendor link, sales-channel link, shipping-profile link, export/domestic compliance rows and an HS-code row. Fixed `product-vendor` link to one-vendor-to-many-products (`isList: true` on the product side — the old definition rejected a second product for the same vendor).
10. ~~Admin product moderation~~ ✅ vendor submissions are created as `draft`; `/products` in the admin app lists the queue (drafts first) with vendor + INR/USD prices and Approve/Unpublish actions calling Medusa's built-in `POST /admin/products/:id`. Drafts stay out of `/store/catalog` (`status: "published"` filter) until approved.
11. ~~Product media + inventory~~ ✅ wizard image upload (`POST /vendor/uploads` → Medusa's `uploadFilesWorkflow`, base64 body, 4 MB cap, JPEG/PNG/WebP/AVIF/GIF only) and real stock: the create route makes an inventory item at the seed's stock location with `stocked_quantity`, and the variant uses `manage_inventory: true` with `required_quantity: 1`, so carts reject quantities over stock. Files go through Medusa's file provider — local `static/` dir (served at `/static`, gitignored) in dev; swap the provider for R2 in production.
12. ~~Order fulfilment~~ ✅ `vendor_shipment` table (one row per order + vendor, since an order can mix vendors) and `POST /vendor/orders/:id/shipment` (creates or updates carrier / tracking number / optional tracking link, `shipped` or `delivered`). Vendor `/orders` has a per-order ship form and a "Mark delivered" action; admin `/orders` now reads `/admin/orders` (was the 5-order dashboard slice) and shows each vendor's shipment. Vendor isolation enforced: another vendor's order returns 404.
13. ~~Payout engine~~ ✅ `POST /admin/payouts/run` settles every delivered vendor shipment not yet in `payout_ledger`: one ledger row per vendor line item (commission = vendor's `commission_rate` %, TDS = 1% u/s 194-O, net = gross − commission − TDS), grouped into one pending `vendor_payout` per vendor. Idempotent on rerun. Admin `/payouts` shows the full list with a Run cycle button and Mark paid / failed (`POST /admin/payouts/:id`); RazorpayX comes later. Also fixed a latent bug: `query.graph` on orders doesn't return line-item totals, so vendor shares and admin item totals silently rendered ₹0 — all three routes now compute `unit_price × quantity`.
14. ~~Customer order tracking~~ ✅ `GET /store/order-status/:id?email=` (public, order id + checkout email must match; anything else is a generic 404) returning items, totals and per-vendor shipments. Storefront `/order/[id]` shows the email form, items, total and each vendor's carrier/tracking link; checkout confirmation now links to it. Guest orders work without customer accounts.
15. ~~Admin moderation gaps~~ ✅ `POST /admin/products/:id/moderate` handles publish/unpublish, reject-with-reason (stored as `metadata.moderation_note`, cleared on approval) and price/stock edits (prices via `updateProductsWorkflow`, stock via `updateInventoryLevelsWorkflow` at the stock location). Admin `/products` rows get an Edit price/stock form (prices prefilled, blank stock = unchanged) and, for drafts, Reject-with-reason. Vendor `/products` shows the reviewer note under the draft badge. Over-stock carts keep failing after edits (verified qty 9 vs stock 7).
16. ~~Search~~ ✅ Meilisearch wired with no new dependency: `src/lib/search.ts` (fetch-based client, silently no-ops when Meili is down) indexes published products on approve (`indexProducts` in the moderate route) and removes them on unpublish; `npm run search:reindex` rebuilds the whole index (run after seeding). Storefront `/products?q=` queries Meili for matching handles, then hydrates through the normal catalog fetch so cards render identically; category chips and Meili-down fall back to the in-memory filter. Env: `MEILISEARCH_HOST` + `MEILISEARCH_API_KEY` (backend `.env`, storefront `.env.local`, commented in `.env.example`).
17. ~~FX hint~~ ✅ the ₹84/$ × 1.6 export-pricing rule moved to `@indikart/ui/utils` (single source; storefront re-exports it) and the wizard's export-price field shows a "Suggested: $X · Use" hint computed from the India price, so INR and USD stay coherent.
18. ~~Storefront i18n~~ ✅ 7 locales: English, Hindi, Tamil, Arabic (RTL), French, German, Spanish. Hand-written dictionaries in `apps/storefront/lib/i18n/`, cookie `indikart-locale`, header + mobile-drawer language switcher. Server components read the cookie (`getT`) and the root layout sets `<html lang dir>`; client components get the initial locale from the layout so the first paint is already translated. Verified with curl per locale (lang/dir + translated nav/categories/hero/footer/PDP/cart).
19. ~~Admin RBAC + audit log~~ ✅ roles on Medusa `user.metadata.role`: `admin` (everything), `ops` (orders, products, vendors, content), `finance` (orders, payouts, reports), `support` (orders, vendors). Unknown roles fall back to `support`. Backend guards every custom admin route (`/admin/me`, `/admin/audit`, dashboard, orders, vendors, products moderate, payouts run/status); denied calls return 403. Middleware also role-gates Medusa's built-in `/admin/products`, `/admin/orders`, `/admin/users` and `/admin/invites` routes (reads vs writes). Admin app filters nav and redirects unauthorised pages to `/?denied=1`. New `admin_audit_log` table (module `admin_audit`) records product moderation and payout actions with actor, role, entity and details; `/audit` is admin-only. Seeded logins: `admin@`, `ops@`, `finance@`, `support@indikart.test` / `supersecret`.

20. ~~Indikartz audit + design docs~~ ✅ `docs/PROJECT_AUDIT.md`, `docs/PLATFORM_ARCHITECTURE.md`, `docs/DATABASE_DESIGN.md`, `docs/IMPLEMENTATION_ROADMAP.md` written before any code changed (stack kept: Medusa/Next; R2 later).
21. ~~Phase 1 — brand, buyer identity, business profiles, supplier shell~~ ✅ User-visible brand renamed Indikart → Indikartz across storefront/vendor/admin/supplier + invoice PDFs. New `buyer` module (`buyer_profile`, `business_profile`) and `supplier` module (`supplier`, `supplier_account`) with additive migrations; `admin_audit_log.actor_type`. Buyer auth via Medusa customer actor: storefront `/register`, `/login`, `/account` (profile + addresses + business profile), httpOnly cookie `indikartz_buyer_token`; backend `/store/account/profile` and `/store/account/business` (customer actor). Admin `/buyers` (approve/revoke business → buyer_type business, audited) and `/suppliers` (create supplier + login, audited); admin RBAC areas `buyers`/`suppliers`. New `apps/supplier` on 3300 (`supplier` auth actor, `/supplier/me`, login + profile shell); `scripts/dev-all.sh` now starts 5 servers. Seeded buyers `buyer1@` / `business1@indikart.test` (`Buyer@123`) and `supplier1@indikart.test` (`Supplier@123`). `account-rules.ts` validation + tests; 12 tests green; typecheck + all 4 app builds clean. Note `@indikart/*` package names unchanged.

22. ~~Phase 2 — catalogue, units, pricing tiers, country availability~~ ✅ New modules `taxonomy` (`taxonomy_country`, `taxonomy_currency`, `unit_of_measure`), `catalog_extension` (`category`, `product_category_link`, `product_extension`, `product_country_availability`, `product_document`) and `pricing_extension` (`product_price_rule`, `pricing_policy`, `vendor_pricing_policy`) with additive migrations; seed adds IN/GB/US/CA/AE/AU + 6 currencies (INR/GBP/USD/CAD/AED/AUD) + 9 units + categories/backfill + default pricing policy. Backend: `GET /store/catalog?country=XX` (destinations, extension, tiers, availability filtering), `GET /store/catalogue`; admin `/admin/catalogue` CRUD with audit on every change, `/admin/pricing` policy/vendor caps + tier approve/reject with discount-cap checks and before/after audit; vendor product create validates/stores unit/MOQ/max/dims/packaging/RFQ flags/destination availability/private document metadata/pending tiers, plus `/vendor/price-rules` (pending tier submissions) and `/vendor/catalogue`. Admin app `/catalogue` and `/pricing` pages + proxy routes (RBAC areas `catalogue`/`pricing` for admin/ops). Vendor wizard adds unit/MOQ/weight/dims/packaging/RFQ/destinations/tier rows and `/products/pricing` adds tiers to existing products. Storefront PDP shows unit/MOQ/tier table, destination selector in header/estimator sets `indikartz_destination` cookie; catalog hides/blocks products unavailable in the selected destination. Validators `catalog-pricing.ts` + 5 tests; typecheck/tests/builds clean. Dev DB note: restored Medusa core `price_rule` table after accidental drop during migration trials; no existing orders/products were touched.

23. ~~Phase 3 — pricing resolution, destination rules and checkout snapshots~~ ✅ New `order_extension` module (`order_finance`, `order_line_extension`, `order_status_history`) + `country_shipping_rule` in `shipping` (additive migrations; existing orders backfilled from `order_summary` totals). `src/lib/order-pricing.ts` resolves tier > wholesale > retail server-side (business-only rules, validity, highest matching `min_qty`), validates destination/MOQ/max/stock/RFQ (`checkout | rfq | blocked`), and computes landed shipping + handling + duty + tax + display-currency FX. Store routes `POST /store/checkout/estimate` and `/prepare` (optional buyer auth): prepare reprices lines, ensures per-destination flat shipping option for the landed fees, snapshots cart metadata, and returns 409 on blocked destinations/products with no order/payment; `GET /store/account/orders`, `GET /admin/orders/:id` (finance/FX, line snapshots, status history, shipments), `GET/POST /admin/shipping-rules` audited; `order.placed` subscriber writes immutable finance/line/status snapshots. Seed: INR region covers IN/GB/US/CA/AE/AU, six country shipping rules; storefront destination + currency display, live cart/checkout estimate breakdown, blocked UX, `/account/orders` invoices + reorder, PLP tier hints; admin order detail page. Verified via HTTP: Scenario A (GB 1 snack → ₹2,596.95, snapshot+payment), B (US 2 snacks + 1 handicraft → ₹7,451.30, 3 lines), G (RU blocked, no order/payment), tier precedence rules; 21 tests pass, typecheck clean, all four Next.js apps build clean (Medusa backend build compiles but the admin bundler fails on upstream `@medusajs/cloud`/`@medusajs/draft-order` optional peer `@medusajs/admin-sdk` imports, unrelated to project code).

24. ~~Cloudflare Workers auto-deploy for Next.js apps~~ ✅ OpenNext (`@opennextjs/cloudflare` 1.21.1, `wrangler` 4.174.0, Next bumped 16.5.1 → 16.5.2) configured per app (`open-next.config.ts`, `wrangler.jsonc` with workers `indikartz-storefront/admin/vendor/supplier`, `public/_headers`, `cf:build`/`cf:deploy` scripts); `.github/workflows/deploy-cloudflare.yml` builds and deploys all four on push to `main` and manual dispatch using `cloudflare/wrangler-action@v4`, validating required secrets and syncing runtime env secrets. Local `cf:build` + `wrangler deploy --dry-run` pass for all four apps. Secrets setup documented in `docs/CLOUDFLARE_DEPLOY.md`.

Local run: `npm run dev:all` (docker Postgres/Redis/Meilisearch + backend 9000, storefront 3000, vendor 3100, admin 3200, supplier 3300; logs in `/tmp/indikart-*.log`). `apps/storefront/.env.local` (gitignored) needs `NEXT_PUBLIC_MEDUSA_BACKEND_URL` and `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (printed by `db:seed`).

The repo now runs React 19 everywhere, so `.npmrc legacy-peer-deps` was removed. `npm install` resolves peers cleanly and `@medusajs/medusa` stays hoisted at the root.
