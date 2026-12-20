# Indikart

> Indian products marketplace. One catalog, two channels: **global export** and **India domestic**. Built in-house, solo.

---

## Start Here

| Order | File | Purpose |
|-------|------|---------|
| 1 | **[PROGRESS.md](doc/PROGRESS.md)** | What exists, what's next, open questions |
| 2 | **[AGENT.md](AGENT.md)** | Rules for AI agents (no commits, no secrets, conventions) |
| 3 | **[SOLO_SPRINT_PLAN.md](doc/SOLO_SPRINT_PLAN.md)** | 28-week solo build order, week by week |
| 4 | **[PROJECT_OVERVIEW.md](doc/PROJECT_OVERVIEW.md)** | Vision, model, scope, success metrics |
| 5 | **[LEGAL_COMPLIANCE.md](doc/LEGAL_COMPLIANCE.md)** | Certificates, licenses, timelines — start this in week 1 |

## Reference

| File | Covers |
|------|--------|
| [TECHNICAL_ARCHITECTURE.md](doc/TECHNICAL_ARCHITECTURE.md) | Stack, data models, API integrations, infra, security |
| [FEATURE_SPEC.md](doc/FEATURE_SPEC.md) | Storefront, vendor portal, admin, shipping, payments, compliance, SEO |
| [UI_UX_PLAN.md](doc/UI_UX_PLAN.md) | Design system, page layouts, components, i18n, a11y, responsive rules |
| [VENDOR_ONBOARDING.md](doc/VENDOR_ONBOARDING.md) | Vendor types, 7-step onboarding, KYC, commissions, payout schedules |
| [SHIPPING_LOGISTICS.md](doc/SHIPPING_LOGISTICS.md) | Rate engine, labels, manifests, tracking, returns, COD reconciliation |
| [PAYMENT_GATEWAYS.md](doc/PAYMENT_GATEWAYS.md) | Stripe, Razorpay, RazorpayX, COD, refunds, reconciliation |
| [CUSTOMS_COMPLIANCE.md](doc/CUSTOMS_COMPLIANCE.md) | HS codes, commercial invoice, packing list, COO, shipping bill, BRC/FIRC, GST refund |
| [DEPLOYMENT_INFRASTRUCTURE.md](doc/DEPLOYMENT_INFRASTRUCTURE.md) | Original Vercel + Railway + R2, CI/CD, monitoring, backups, DR design |
| [DEPLOYMENT_GUIDE.md](doc/DEPLOYMENT_GUIDE.md) | Runbook for the running system: backend build/start, Workers deploy, webhooks, smoke checklist |
| [ENVIRONMENT.md](doc/ENVIRONMENT.md) | Every environment variable: where it lives, required or not, what it switches on |
| [KNOWN_LIMITATIONS.md](doc/KNOWN_LIMITATIONS.md) | What the build cannot do yet + owner decisions blocking launch |
| [API_DOCUMENTATION.md](doc/API_DOCUMENTATION.md) | Store, vendor, supplier and admin API surface with auth notes |
| [EXPORT_WORKFLOWS.md](doc/EXPORT_WORKFLOWS.md) | Export ops: documents, compliance checks, shipment exceptions |
| [TESTING_REPORT.md](doc/TESTING_REPORT.md) | Automated suite (167 tests), live smoke checks, known test limits |
| [SEO_CONTENT_STRATEGY.md](doc/SEO_CONTENT_STRATEGY.md) | Keywords, content architecture, international SEO, marketplace SEO |
| [AGENCY_BRIEF.md](doc/AGENCY_BRIEF.md) | Historical planning doc — not used, kept for reference |
| [DEVELOPMENT_ROADMAP.md](doc/DEVELOPMENT_ROADMAP.md) | Historical team roadmap — superseded by SOLO_SPRINT_PLAN.md |

---

## What the Product Is

| | Global (export) | India (domestic) |
|---|---|---|
| Currency | USD, EUR, GBP, AED, SGD, AUD, CAD, CHF, JPY | INR |
| Payments | Stripe (cards, wallets, local methods) | Razorpay (UPI, cards, netbanking), COD |
| Shipping | Shiprocket intl / ClickPost, DDP landed cost | Shiprocket domestic, 1-3 days |
| Tax | Zero-rated GST export, refundable | GST slabs, tax-inclusive MRP |
| Documents | Commercial invoice, packing list, COO, shipping bill | GST invoice, e-way bill |

Vendors get one portal for both channels, automated compliance documents, and INR payouts with TDS handled.

---

## Stack

```
Storefront   Next.js 16 (App Router, TS, Tailwind, next-intl, PWA)
Vendor/Admin Next.js 16
Backend      Medusa v2 (Node + TS) + PostgreSQL + Redis/BullMQ
Search       Meilisearch
Payments     Stripe (global) · Razorpay + RazorpayX (India, payouts)
Shipping     Shiprocket (primary) · ClickPost (backup)
Customs      EasyPost + PDF templates
Hosting      Cloudflare Workers (frontend, GitHub Actions) · Railway (backend) · Cloudflare R2 (assets)
Monitoring   Sentry · Logtail · Better Uptime
```

---

## Repo Status

```
packages/config   Tailwind / TS / Prettier — done
packages/ui       Button, Input, Label, Card, Badge, Skeleton — partial
apps/storefront   Next.js 16 home + product grid + PDP (unit/MOQ/tier pricing/destination availability) + Meilisearch search + server-priced cart & checkout (landed shipping/duty/tax/FX estimate, blocked destinations) + buyer accounts (orders, invoices, reorder) + order tracking with snapshot breakdown + 7-locale i18n — done
apps/vendor       Next.js 16 vendor portal (login, dashboard, products + add-product wizard with image upload, stock, units/MOQ/dimensions, export destinations, tier pricing editor, orders with shipment tracking, payouts, settings) — done
apps/admin        Next.js 16 ops dashboard (login, overview, orders + order detail with price/FX/status snapshots + per-vendor shipments + invoice/packing-list PDFs, product moderation (approve / reject-with-reason / price & stock edits), catalogue (countries, currencies, units, categories), pricing (tier approval queue, global policy, vendor caps), vendors, buyers + business verification, suppliers, payouts with run-cycle & mark-paid, content, reports, settings, audit log, role-based access) — done
apps/supplier     Next.js 16 supplier portal (login, profile/dashboard shell; purchase orders in Phase 5) — done
packages/medusa   Medusa v2 backend + 14 custom modules — Phases 0–8 complete
                  Payments (Stripe live, Razorpay adapter live), RFQ→order, dual business models, ledgers/refunds,
                  finance reconciliation (admin /reports + /admin/reconciliation), export ops/compliance/private docs, notifications + email outbox, admin APIs
                  Vendor onboarding API: register → business details → KYC → payout setup → agreement
```

Start everything with one command (docker + backend + all three apps, Node 22):
```
npm run dev:all
```
Storefront: http://localhost:3000. Vendor portal: http://localhost:3100 (`vendor1@indikart.test` … `vendor10@indikart.test` / `Indikart@123`). Admin: http://localhost:3200 (`admin@indikart.test`, `ops@indikart.test`, `finance@indikart.test`, `support@indikart.test` / `supersecret`). Supplier portal: http://localhost:3300 (`supplier1@indikart.test` / `Supplier@123`). Backend: http://localhost:9000. Logs: `/tmp/indikart-*.log`. Seeded buyer accounts: `buyer1@indikart.test` (individual) and `business1@indikart.test` (business profile pending verification) / `Buyer@123`.

Manual run: `npm install` then `npm run dev` → http://localhost:3000.

Checks: `npm test` (167 unit tests) · `npm run typecheck` · `npm run lint` (ESLint flat config, monorepo-wide).
The seed prints a `pk_...` publishable key; put it and `NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://localhost:9000` in `apps/storefront/.env.local`. Without them the storefront falls back to its bundled sample catalog.
Order paperwork (GST tax invoice, export commercial invoice, packing list) is generated as PDF by the backend. Set `SELLER_LEGAL_NAME`, `SELLER_ADDRESS`, `SELLER_GSTIN`, `SELLER_STATE`, `SELLER_IEC`, `SELLER_PAN` in `packages/medusa/.env`; missing GSTIN/IEC stamps the PDF **DRAFT**. See `.env.example`.
Product images upload through Medusa's file provider. Dev uses the local provider (`packages/medusa/static/`, served at `/static`, gitignored); set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` to use Cloudflare R2 in production — no code change needed, and admin Settings shows which provider is live. Sensitive documents (KYC, PO, RFQ attachments) are stored inline in Postgres and served through signed, expiring links instead.
Production deployment (backend build/start, Cloudflare Workers, webhooks, post-deploy smoke checklist): [DEPLOYMENT_GUIDE.md](doc/DEPLOYMENT_GUIDE.md). Variables: [ENVIRONMENT.md](doc/ENVIRONMENT.md). Open gaps and owner decisions: [KNOWN_LIMITATIONS.md](doc/KNOWN_LIMITATIONS.md).
Node 22 is required for Medusa (`nvm use` reads `.nvmrc`). Details in [PROGRESS.md](doc/PROGRESS.md).

---

## Cost Reality (solo, not agency)

| Item | Estimate |
|------|----------|
| Infrastructure (6 months) | ~$1,500 |
| Domains + SSL | ~$100 |
| Legal / compliance (India) | ~$600 |
| Optional contractors (customs engine, pen test, QA) | ~$3,000 |
| **Cash total** | **~$5,200 / ₹4.3L** |
| Main investment | Your time, ~500-600 hours |

---

## Legal: Do This in Week 1

Pvt Ltd → PAN/TAN → GST (regular) → IEC → AD Code + current account → RCMC if your category needs it. All four of the first steps block real money and real shipments. Full checklist and costs: [LEGAL_COMPLIANCE.md](doc/LEGAL_COMPLIANCE.md).

---

## Top Risks

| Risk | Mitigation |
|------|------------|
| Legal delays (IEC / GST / AD code) | Start week 1; build in Stripe test + Shiprocket sandbox meanwhile |
| Medusa v2 multi-vendor module maturity | Confirm before Sprint 4; custom module fallback |
| Customs complexity | Ship PDF templates first; contractor for engine v2 |
| Burnout (solo) | Hard cap 20 hrs/week; one weekend off per month |
| Scope creep | No new features after Sprint 8 — bugs only |

---

## License

Proprietary. Third-party open-source components keep their own licenses (MIT/Apache 2.0). Owner commits; agents never do.
