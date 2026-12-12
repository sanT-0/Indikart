# PROGRESS

Last updated: 2026-12-12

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
| `apps/storefront` (Next.js 16 + React 19) | ✅ | home, `/products` grid + category filter + text search, `/products/[handle]` PDP, `/cart`, `/checkout`, header/footer, dual price from one FX+uplift rule, security headers, sitemap/robots, `lib/products.test.ts`. Catalog reads the live backend (`lib/catalog.ts` → `/store/catalog`) with ISR (60s), falling back to the bundled sample catalog. Cart is a real Medusa cart (`lib/store-client.ts`): add/update/remove sync to the backend and `/checkout` places an order with the built-in manual payment provider. |
| ESLint runnable across workspaces | ⬜ | no shared config or deps yet; deferred — typecheck is the guard for now |
| `apps/vendor` (Next.js 16 vendor portal, port 3100) | ✅ | Email/password login against Medusa's built-in auth (`/auth/vendor/emailpass`, actor type `vendor`), HttpOnly session cookie. Pages: dashboard stats + recent orders, `/products`, `/orders`, `/payouts`, `/settings` (business/KYC/bank). Data comes from authenticated `/vendor/me` in one request; every vendor sees only their own products and order lines. Seeded logins: `vendor1@indikart.test` … `vendor10@indikart.test` / `Indikart@123` (dev only). |
| Vendor onboarding API (`/vendor/applications/*`) | ✅ | Full 7-step flow: register → business details (PAN/GSTIN validation, GSP mock) → KYC upload (4 docs: GST cert, PAN, cancelled cheque, signatory ID, auto-advances to compliance_check) → payout setup (RazorpayX penny drop mock) → agreement (creates Vendor record, links auth_identity, sets commission rate by category). |
| `apps/admin` (ops dashboard) | ✅ | Next.js 16, port 3200. Email/password login against Medusa's built-in `user` actor (`/auth/user/emailpass`), HttpOnly session cookie. Pages: overview stats + recent orders/vendors + pending payouts, `/orders`, `/vendors`, `/payouts`, `/content`, `/reports`, `/settings`. Data comes from authenticated `/admin/dashboard`, `/admin/orders`, `/admin/vendors`, `/admin/payouts`. Custom `/admin/*` routes rely on the framework's built-in admin auth (registered `user` actor), so a real Medusa user is seeded: `admin@indikart.test` / `supersecret` (dev only). |
| `packages/medusa` (backend) | ✅ | custom modules: vendor, export-compliance, shipping, payout, product-extension; Redis cache/event-bus/workflow-engine/locking; local file provider. `db:generate` + `db:migrate` run clean → 24 custom tables plus product↔vendor and product↔compliance link tables. Store routes `/store/catalog` (storefront-shaped, sales-channel scoped, vendor fields whitelisted), `/store/vendors`, `/store/products/:id/{export,domestic}-compliance`; vendor route `/vendor/me` (requires `authenticate("vendor")`); admin routes `/admin/dashboard`, `/admin/orders`, `/admin/vendors`, `/admin/payouts` (framework admin auth, registered `user` actor). `npm run db:seed` creates 2 regions, 1 sales channel, publishable key, 10 products + 10 vendors with metadata, links and compliance rows, a default shipping profile, an India service zone with a flat shipping option, and links the stock location to the sales channel and manual fulfillment/payment providers. Models live under `src/modules/<name>/models/entities.ts`. |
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
9. Product creator wizard (7 steps) in vendor portal.

Local run: `docker compose up -d`, `cd packages/medusa && npm run dev`, then `npm run dev` at the root. `apps/storefront/.env.local` (gitignored) needs `NEXT_PUBLIC_MEDUSA_BACKEND_URL` and `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (printed by `db:seed`).

The repo now runs React 19 everywhere, so `.npmrc legacy-peer-deps` was removed. `npm install` resolves peers cleanly and `@medusajs/medusa` stays hoisted at the root.
