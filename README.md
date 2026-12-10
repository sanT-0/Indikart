# Indikart

> Indian products marketplace. One catalog, two channels: **global export** and **India domestic**. Built in-house, solo.

---

## Start Here

| Order | File | Purpose |
|-------|------|---------|
| 1 | **[PROGRESS.md](PROGRESS.md)** | What exists, what's next, open questions |
| 2 | **[AGENT.md](AGENT.md)** | Rules for AI agents (no commits, no secrets, conventions) |
| 3 | **[SOLO_SPRINT_PLAN.md](SOLO_SPRINT_PLAN.md)** | 28-week solo build order, week by week |
| 4 | **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** | Vision, model, scope, success metrics |
| 5 | **[LEGAL_COMPLIANCE.md](LEGAL_COMPLIANCE.md)** | Certificates, licenses, timelines — start this in week 1 |

## Reference

| File | Covers |
|------|--------|
| [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | Stack, data models, API integrations, infra, security |
| [FEATURE_SPEC.md](FEATURE_SPEC.md) | Storefront, vendor portal, admin, shipping, payments, compliance, SEO |
| [UI_UX_PLAN.md](UI_UX_PLAN.md) | Design system, page layouts, components, i18n, a11y, responsive rules |
| [VENDOR_ONBOARDING.md](VENDOR_ONBOARDING.md) | Vendor types, 7-step onboarding, KYC, commissions, payout schedules |
| [SHIPPING_LOGISTICS.md](SHIPPING_LOGISTICS.md) | Rate engine, labels, manifests, tracking, returns, COD reconciliation |
| [PAYMENT_GATEWAYS.md](PAYMENT_GATEWAYS.md) | Stripe, Razorpay, RazorpayX, COD, refunds, reconciliation |
| [CUSTOMS_COMPLIANCE.md](CUSTOMS_COMPLIANCE.md) | HS codes, commercial invoice, packing list, COO, shipping bill, BRC/FIRC, GST refund |
| [DEPLOYMENT_INFRASTRUCTURE.md](DEPLOYMENT_INFRASTRUCTURE.md) | Vercel + Railway + R2, CI/CD, monitoring, backups, DR |
| [SEO_CONTENT_STRATEGY.md](SEO_CONTENT_STRATEGY.md) | Keywords, content architecture, international SEO, marketplace SEO |
| [AGENCY_BRIEF.md](AGENCY_BRIEF.md) | Historical planning doc — not used, kept for reference |
| [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) | Historical team roadmap — superseded by SOLO_SPRINT_PLAN.md |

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
Storefront   Next.js 14 (App Router, TS, Tailwind, next-intl, PWA)
Vendor/Admin Next.js 14
Backend      Medusa v2 (Node + TS) + PostgreSQL + Redis/BullMQ
Search       Meilisearch
Payments     Stripe (global) · Razorpay + RazorpayX (India, payouts)
Shipping     Shiprocket (primary) · ClickPost (backup)
Customs      EasyPost + PDF templates
Hosting      Vercel (frontend) · Railway (backend) · Cloudflare R2 (assets)
Monitoring   Sentry · Logtail · Better Uptime
```

---

## Repo Status

```
packages/config   Tailwind / TS / Prettier — done
packages/ui       Button, Input, Label, Card, Badge, Skeleton — partial
apps/storefront   Next.js 14 home + product grid + PDP — done (static sample data)
packages/medusa   not scaffolded yet
```

Run it: `npm install` then `npm run dev` → http://localhost:3000. Details in [PROGRESS.md](PROGRESS.md).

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

Pvt Ltd → PAN/TAN → GST (regular) → IEC → AD Code + current account → RCMC if your category needs it. All four of the first steps block real money and real shipments. Full checklist and costs: [LEGAL_COMPLIANCE.md](LEGAL_COMPLIANCE.md).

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
