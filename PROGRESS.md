# PROGRESS

Last updated: 2026-12-10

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
| `apps/storefront` (Next.js 14) | ✅ | home, `/products` grid + category filter, `/products/[handle]` PDP, header/footer, dual-price (INR≈USD), sample data in `lib/products.ts` |
| ESLint runnable across workspaces | ⬜ | config package has deps but shareable-config resolution fails; deferred — typecheck is the guard for now |
| `apps/vendor` (vendor portal) | ⬜ | |
| `apps/admin` (ops dashboard) | ⬜ | |
| `packages/medusa` (backend) | ⬜ | |
| Docker Compose (Postgres, Redis, Meilisearch) | ⬜ | |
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
- Whether Storybook is needed at all, or component previews inside the storefront are enough.
- Legal entity state (registered office) and bank choice for AD Code speed.

---

## Immediate Next Task

1. Add Docker Compose (Postgres, Redis, Meilisearch) before starting `packages/medusa` in Sprint 1.
2. Scaffold `packages/medusa` (Medusa v2) with the Product/Vendor/Order models from `TECHNICAL_ARCHITECTURE.md`.
3. Point the storefront's `lib/products.ts` at the Medusa Store API instead of static data.

Storefront done: `npm install && npm run dev` serves home, product grid (with category filter) and PDP on :3000. Verified build + typecheck clean.

Deferred: ESLint wiring (shareable config resolution), cart/checkout state, real product images, Medusa backend.
