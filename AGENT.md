# AGENT.md — Working Instructions for AI Agents

Read this before touching anything in this repo.

## 1. Hard Rules

- **Never run `git commit`, `git push`, `git tag`, or any history rewrite.** The owner commits. Staging/`git add` is fine only if explicitly asked.
- **Never set or change `user.name` / `user.email`** in git config. No co-author trailers, no "Generated with" footers.
- **Never commit secrets.** Real keys live in `.env.local` (gitignored). Only `.env.example` is tracked, with empty values.
- Do not delete or rewrite the docs in this repo without confirming — they are the product spec.
- Do not add a dependency if the platform, standard library, or an existing package already does the job.

## 2. What This Project Is

**Indikartz** — hybrid international B2B + B2C export marketplace (India → global, with India domestic retained) on one codebase:

| Channel | Currency | Payments | Shipping | Docs |
|---------|----------|----------|----------|------|
| Global (export) | USD/EUR/GBP/AED/... | Stripe | Shiprocket / ClickPost intl | Commercial invoice, packing list, COO, shipping bill |
| India (domestic) | INR | Razorpay, COD | Shiprocket domestic | GST invoice, e-way bill |

One catalog, one vendor portal, dual compliance.

## 3. Read Order (source of truth)

1. `doc/PROJECT_OVERVIEW.md` — scope, model, success metrics
2. `doc/FEATURE_SPEC.md` — what the product must do
3. `doc/TECHNICAL_ARCHITECTURE.md` — stack, data models, integrations
4. `doc/PROGRESS.md` — what exists now and what is next
5. `doc/SOLO_SPRINT_PLAN.md` — week-by-week build order
6. Reference: `doc/VENDOR_ONBOARDING.md`, `doc/SHIPPING_LOGISTICS.md`, `doc/PAYMENT_GATEWAYS.md`, `doc/CUSTOMS_COMPLIANCE.md`, `doc/UI_UX_PLAN.md`, `doc/SEO_CONTENT_STRATEGY.md`, `doc/DEPLOYMENT_INFRASTRUCTURE.md`, `doc/LEGAL_COMPLIANCE.md`

`AGENCY_BRIEF.md` is a historical planning doc — this project is built in-house, not outsourced.

## 4. Stack — Do Not Substitute

| Layer | Choice |
|-------|--------|
| Backend | Medusa v2 (Node + TypeScript) |
| Storefront | Next.js 16 App Router + React 19 + TypeScript + Tailwind |
| Database | PostgreSQL |
| Cache / queue | Redis + BullMQ |
| Search | Meilisearch |
| Payments | Stripe (global) + Razorpay / RazorpayX (India, payouts) |
| Shipping | Shiprocket primary, ClickPost backup |
| Hosting | Vercel (frontend) + Railway (backend) |
| Assets | Cloudflare R2 |

## 5. Repo Layout (target)

```
apps/
  storefront/   Next.js buyer site (multi-currency, i18n, PWA, buyer accounts)
  vendor/       Next.js vendor portal (onboarding, catalog, payouts)
  admin/        Next.js ops dashboard
  supplier/     Next.js supplier portal (purchase orders, dispatch updates)
packages/
  medusa/       Medusa v2 backend + custom modules (vendor, customs, shipping, payouts)
  ui/           Shared React components (@indikart/ui)
  config/       Shared Tailwind, TS, Prettier config (ESLint deferred)
```

Canonical Indikartz audit/design docs live in `docs/` (`PROJECT_AUDIT.md`, `PLATFORM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `IMPLEMENTATION_ROADMAP.md`); `doc/PROGRESS.md` is the running log. All five apps exist today. Internal package/import names stay `@indikart/*`; user-facing brand is **Indikartz**.

## 6. Coding Conventions

- TypeScript strict. No `any` unless interfacing with an untyped third-party payload (then narrow it at the boundary).
- Money: integers in minor units (paise/cents). Never floats for money.
- Currency/date formatting: `packages/ui/src/utils/cn.ts` helpers (`formatCurrency`, `formatDate`). Do not hand-roll formatting.
- Components: server components by default; add `'use client'` only for state, effects, or events.
- Styling: Tailwind classes only, tokens from `packages/config/tailwind.config.ts`. Brand = `brand-*` (indigo), `saffron-*`, `emerald-*`. No raw hex in components.
- Accessibility: labels on every input, `aria-*` on interactive icons, keyboard reachable, 44px touch targets. Non-negotiable.
- Every new non-trivial branch/parser/loop gets one small test or assert-based self-check. Trivial edits need none.
- Comments only for the *why* code cannot show. One line.
- Shortcut with a known limit gets: `shortcut: <limit>, <when to upgrade>`.

## 7. Domain Invariants (getting these wrong is a bug)

- A product is `is_exportable` and/or `is_domestic`. Export requires an 8-digit HS code. Domestic requires an HSN code + GST rate.
- Export orders are GST zero-rated and need a commercial invoice + packing list before shipping. Domestic orders need a GST invoice.
- Vendors get paid only on delivered orders, minus commission, shipping they didn't pay, gateway fees, and 1% TDS u/s 194-O.
- COD orders are `payment_pending` until remittance is reconciled. Never mark them paid on delivery scan alone.
- Invoices, shipping bills, and BRC/FIRC records are retained 7 years.

## 8. When Stuck

- Prefer reading the docs above over guessing.
- If a requirement is missing, add it to `PROGRESS.md` under "Open questions" instead of inventing product behavior.
- If a change touches money, compliance, or auth, state the risk in your reply before implementing.
