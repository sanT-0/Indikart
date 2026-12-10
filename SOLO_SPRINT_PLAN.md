# Solo Build Sprint Plan: Indikart

> **Velocity Assumption:** 20 focused hrs/week (evenings + weekends)  
> **Stack:** Medusa v2 + Next.js 14 + TypeScript + Tailwind  
> **Goal:** Launch MVP in **28 weeks (7 months)** — solo

---

## Sprint Structure

| Sprint | Weeks | Focus | Deliverable |
|--------|-------|-------|-------------|
| **Sprint 0** | 1-2 | Foundation & Legal Kickoff | Repo, CI/CD, Medusa+Next.js running, Legal filed |
| **Sprint 1** | 3-4 | Core Catalog & Search | Products, variants, categories, HS codes, Meilisearch |
| **Sprint 2** | 5-6 | Storefront Core | Homepage, PLP, PDP, Cart, i18n (EN/HI) |
| **Sprint 3** | 7-8 | Checkout & Payments | Address → Shipping → Payment (Stripe+Razorpay test) |
| **Sprint 4** | 9-10 | Vendor Portal MVP | Onboarding, KYC, Product creator, Orders view |
| **Sprint 5** | 11-12 | Shipping & Logistics | Shiprocket rates, labels, tracking, manifests |
| **Sprint 6** | 13-14 | Export Compliance Engine | Commercial invoice, packing list, HS validation |
| **Sprint 7** | 15-16 | Vendor Payouts & Admin | RazorpayX, Commission, TDS, Admin dashboard |
| **Sprint 8** | 17-18 | India Features & Polish | GST invoices, COD, Regional languages, PWA |
| **Sprint 9** | 19-20 | Hardening & Testing | Load test, Security audit, Bug bash, CA review |
| **Sprint 10** | 21-22 | Soft Launch | 5 vendors, 20 test orders (domestic + export) |
| **Sprint 11** | 23-24 | Iterate & Fix | Vendor feedback, buyer feedback, performance |
| **Sprint 12** | 25-26 | Production Launch | Go-live, Monitoring, Support docs |
| **Buffer** | 27-28 | Contingency | Overflow, holidays, unexpected complexity |

---

## Weekly Time Allocation (20 hrs)

| Activity | Hours | When |
|----------|-------|------|
| **Deep Work (Code)** | 10 hrs | 2hr × 3 weeknights + 4hr weekend |
| **Learning/Research** | 3 hrs | 1hr × 3 weeknights |
| **Legal/Compliance Coord** | 2 hrs | Weekend calls/emails |
| **Design/UX Decisions** | 2 hrs | Weekend |
| **Testing/Debugging** | 2 hrs | End of each coding session |
| **Admin/Planning** | 1 hr | Sunday planning |

---

## Sprint 0: Foundation (Weeks 1-2)

### Week 1
- [ ] **Legal:** Engage CA firm, submit director docs for Pvt Ltd incorporation
- [ ] **Repo:** Create monorepo (`apps/storefront`, `apps/admin`, `packages/medusa`, `packages/ui`, `packages/config`)
- [ ] **Docker Compose:** Postgres 16, Redis 7, Meilisearch
- [ ] **Medusa v2:** Install, configure, `medusa develop` works
- [ ] **Next.js 14:** App Router, TypeScript, Tailwind, ESLint, Prettier
- [ ] **CI/CD:** GitHub Actions — lint, typecheck, test, build, deploy preview
- [ ] **Vercel + Railway:** Staging environments connected

### Week 2
- [ ] **Design System:** Colors, typography, spacing tokens → Tailwind config + CSS variables
- [ ] **Storybook:** Setup with React, Tailwind, a11y addon
- [ ] **Core Components:** Button, Input, Card, Modal, Badge, Avatar, Skeleton
- [ ] **Legal:** Follow up CA — incorporation certificate target
- [ ] **Domain:** Buy `indikart.store`, `indikart.in`, `indikart.global`
- [ ] **Email:** Resend account, transactional templates scaffold

**Done when:** `npm run dev` starts Medusa (9000) + Next.js (3000), Storybook runs, staging deploys work

---

## Sprint 1: Core Catalog (Weeks 3-4)

### Week 3
- [ ] **Medusa Migrations:** Extend Product — `is_exportable`, `is_domestic`, `hs_code`, `origin_country`, `export_compliance`, `domestic_compliance`
- [ ] **Vendor Entity:** Create custom Medusa module — Vendor, KYC, Bank, Commission
- [ ] **HS Code Master Table:** Seed 5000+ codes with GST rates, restrictions
- [ ] **Category Tree:** Nested categories with dynamic attributes
- [ ] **Meilisearch Sync:** Products, variants, categories — facets, typo-tolerance

### Week 4
- [ ] **Admin UI:** Product CRUD with compliance fields, HS code validator
- [ ] **Price Sets:** Multi-currency (15 currencies), tax-inclusive (India) vs exclusive (Export)
- [ ] **FX Rate Service:** Daily cron (CurrencyLayer → DB), fallback cache
- [ ] **Search API:** Meilisearch integration — filters, sorting, pagination
- [ ] **Legal:** GST application filed, IEC application submitted

**Done when:** Admin can create product with HS code, search returns <100ms, prices show in 3 currencies

---

## Sprint 2: Storefront Core (Weeks 5-6)

### Week 5
- [ ] **Homepage:** Hero, category strip, featured collections, trust bar, artisan stories carousel
- [ ] **PLP:** Grid, filters (drawer mobile), sort, pagination, URL state sync
- [ ] **PDP:** Image gallery, variant selector, price display, shipping estimator, artisan story, specs, FAQ
- [ ] **Cart:** Drawer + page, persistent (localStorage + server), quantity, promo code input

### Week 6
- [ ] **i18n:** next-intl setup — EN + HI, Crowdin integration, RTL support (Arabic)
- [ ] **Currency Switcher:** Header dropdown, 15 currencies, persists, updates prices
- [ ] **Language Switcher:** Flag + native name, persists
- [ ] **PWA:** Manifest, Service Worker (Workbox), offline cart (IndexedDB)
- [ ] **Legal:** IEC received, bank account opened, AD Code application submitted

**Done when:** Full browse → cart flow works in EN/HI, 3 currencies, PWA installable

---

## Sprint 3: Checkout & Payments (Weeks 7-8)

### Week 7
- [ ] **Checkout Wizard:** 4-step — Address → Shipping → Payment → Review
- [ ] **Address Form:** Autocomplete (Google Places), validation per country
- [ ] **Shipping Estimator:** Dynamic per address — Shiprocket domestic + intl rates
- [ ] **Stripe Integration:** PaymentIntent, Elements, webhooks, test cards
- [ ] **Razorpay Integration:** Checkout, UPI, Cards, NetBanking, COD, webhooks

### Week 8
- [ ] **Payment Collection:** Medusa payment sessions, capture, refund, partial
- [ ] **Order Creation:** Cart → Order workflow, inventory hold, email confirmations
- [ ] **COD Flow:** Order confirmed (payment_pending) → Shiprocket COD label → Reconciliation
- [ ] **Webhook Handling:** Idempotent, retry logic, error alerting
- [ ] **Legal:** AD Code active, Stripe + Razorpay production applications submitted

**Done when:** Test orders complete end-to-end (Stripe + Razorpay + COD) in test mode

---

## Sprint 4: Vendor Portal MVP (Weeks 9-10)

### Week 9
- [ ] **Vendor Auth:** Register → Email/Phone OTP → Business Details → KYC Upload
- [ ] **KYC Flow:** GST cert, PAN, Cancelled cheque, Signatory ID → S3/R2 presigned upload
- [ ] **GSTIN Verification:** GSP API integration, auto-fetch, composition scheme rejection
- [ ] **Bank Verification:** RazorpayX penny drop, fund account creation
- [ ] **Commission Agreement:** Digital sign, PDF generation, stored with timestamp

### Week 10
- [ ] **Vendor Dashboard:** Overview (revenue, orders to ship, pending payout, performance)
- [ ] **Product Creator (7-step):** Category → Basics → Attributes → Variants → Images → Pricing → Compliance
- [ ] **Bulk Import:** CSV template, validation, preview, error report
- [ ] **Order Management:** Filter Export/Domestic, print packing slip, generate label, mark shipped
- [ ] **Payouts View:** Upcoming, history, statements, tax docs

**Done when:** Vendor can onboard, KYC approved, add product, receive order, print label

---

## Sprint 5: Shipping & Logistics (Weeks 11-12)

### Week 11
- [ ] **Shiprocket Client:** Auth, rate, label, track, manifest, cancel — wrapper with retry
- [ ] **Shipping Profiles Admin:** Zones, methods, providers, restrictions, COD config
- [ ] **Rate Calculator:** Vendor origin → buyer destination, multi-vendor cart aggregation
- [ ] **Label Generation:** Auto on payment capture, background job, PDF stored (R2)
- [ ] **Manifest Generation:** Daily cron, bulk PDF for courier pickup

### Week 12
- [ ] **Tracking Sync:** Webhook + polling fallback, normalized status events
- [ ] **Buyer Tracking Page:** Public link, timeline, map, estimated delivery
- [ ] **Vendor Label Print:** Portal button → thermal-friendly PDF (4x6)
- [ ] **COD Reconciliation:** Weekly CSV import → match AWB → update payment status
- [ ] **ClickPost Backup:** Integration for international fallback

**Done when:** Real label prints, tracking updates, COD reconciles automatically

---

## Sprint 6: Export Compliance Engine (Weeks 13-14)

### Week 13
- [ ] **Commercial Invoice Generator:** EasyPost template + custom PDF — all customs fields
- [ ] **Packing List Generator:** Weights, dims, package count, marks
- [ ] **Certificate of Origin:** Chamber template, only for countries requiring it
- [ ] **HS Code Validation:** DGFT restricted list check on product create
- [ ] **Export Order Detail Page:** Admin + Vendor — all docs downloadable

### Week 14
- [ ] **Shipping Bill Data Export:** ICEGATE format JSON → CA template
- [ ] **BRC/FIRC Tracking:** Auto-match bank statements to export orders
- [ ] **Duty Calculator:** Destination country rates per HS code (50+ countries)
- [ ] **Landed Cost Display:** Product + Shipping + Duties + Taxes at checkout
- [ ] **Legal:** RCMC obtained (if category needs), CA validates invoice formats

**Done when:** Every export order generates compliant commercial invoice + packing list automatically

---

## Sprint 7: Vendor Payouts & Admin (Weeks 15-16)

### Week 15
- [ ] **Payout Engine:** Per vendor, per schedule — commission, shipping charges, fees, TDS
- [ ] **TDS Calculation:** 10% on commission+fees (194J), Form 16A quarterly generation
- [ ] **RazorpayX Integration:** Contact, fund account, bulk payout, webhook handling
- [ ] **Payout Schedule:** Weekly/Biweekly/Monthly, min amount, retry logic (3x)
- [ ] **Vendor Payout Dashboard:** Pending, processing, failed, history, statements

### Week 16
- [ ] **Admin Orders:** List, filter, detail, bulk actions, print labels, export CSV
- [ ] **Admin Vendors:** KYC review queue, commission edit, payout health, performance
- [ ] **Admin Payouts:** Schedule run, retry failed, download reports
- [ ] **Content CMS:** Pages, banners, menus, SEO fields, multi-language
- [ ] **GST Reports:** GSTR-1 data (B2B, B2C, Export), GSTR-3B summary export

**Done when:** Admin runs payout, vendors receive money, Form 16A generates, GST data exports clean

---

## Sprint 8: India Features & Polish (Weeks 17-18)

### Week 17
- [ ] **GST Invoices:** B2B (GSTIN), B2C, Export (zero-rated) — auto-generated, IRN ready
- [ ] **E-Way Bill:** Auto-generate for interstate >₹50k via NIC API
- [ ] **Regional Languages:** TA, TE, KA, ML, BN, GU, MR, PA via Crowdin
- [ ] **UPI Deep Links/QR:** Razorpay UPI intent, collect, QR display
- [ ] **COD Confirmation:** OTP/IVR flow to reduce RTO

### Week 18
- [ ] **Pincode Serviceability:** PDP + Checkout check via Shiprocket
- [ ] **Free Shipping Threshold:** Configurable cart promotion
- [ ] **Festive Banners:** Scheduled publish via CMS
- [ ] **Performance:** LCP < 2.5s, API p95 < 500ms, bundle analysis
- [ ] **Accessibility Audit:** axe-core, manual keyboard/screen reader test

**Done when:** India checkout feels native (COD, UPI, GST, pincode), 8 languages work

---

## Sprint 9: Hardening (Weeks 19-20)

### Week 19
- [ ] **Load Testing:** k6 — 500 VU, 10 min — p95 < 500ms, 0% errors
- [ ] **Security Audit:** OWASP Top 10, dependency scan, secrets scan
- [ ] **Error Tracking:** Sentry (FE+BE), alert rules (error spike, payment failure)
- [ ] **Logging:** Structured JSON, correlation IDs, Logtail/Datadog
- [ ] **Database:** Indexes, connection pooling, read replica, query plans < 10ms

### Week 20
- [ ] **Cache Strategy:** Redis — sessions, cart, rates, FX (hit rate > 90%)
- [ ] **Backup/Restore Test:** PG dump + restore staging, RTO < 1hr
- [ ] **Disaster Runbook:** Written, reviewed — DB failover, security incident
- [ ] **SOP Docs:** Order ops, vendor onboarding, payouts, compliance, shipping
- [ ] **CA Final Review:** GST invoices, RFD-01 data, export compliance docs

**Done when:** Load test passes, security audit clean, SOPs written, CA signs off

---

## Sprint 10: Soft Launch (Weeks 21-22)

### Week 21
- [ ] **Recruit 5 Vendors:** Handicrafts, textiles, spices, ayurveda, home decor
- [ ] **Load 50 Products:** 25 export-ready, 25 domestic — images, HS codes, prices
- [ ] **Test Orders — Domestic (10):** COD + Prepaid — full flow to delivery
- [ ] **Test Orders — Export (10):** US, UAE, UK, Germany — docs → ship → clear → deliver
- [ ] **Monitor:** Error rates, payout success, shipping exceptions, vendor questions

### Week 22
- [ ] **Vendor Feedback Sessions:** 30 min each — UX pain points, missing features
- [ ] **Buyer Feedback:** NPS, usability, landed cost accuracy, delivery experience
- [ ] **Fix Critical Bugs:** Priority 1 only — payments, shipping, payouts
- [ ] **Iterate Vendor Portal:** Bulk actions, better order filters, mobile improvements
- [ ] **Iterate Storefront:** Search relevance, PDP clarity, checkout friction

**Done when:** 20 real orders processed end-to-end, vendors + buyers happy, zero critical bugs

---

## Sprint 11: Iterate & Fix (Weeks 23-24)

### Week 23
- [ ] **Performance Fixes:** Slow queries, bundle size, image optimization
- [ ] **Edge Cases:** Failed payout retry, customs hold, COD refusal, return flow
- [ ] **Vendor Features:** Order export, better analytics, low stock alerts
- [ ] **Buyer Features:** Order history, reorder, wishlist, review prompts

### Week 24
- [ ] **SEO Polish:** Meta tags, schema, sitemap, hreflang, Core Web Vitals
- [ ] **Analytics:** Funnel tracking, vendor cohort, buyer LTV, geographic
- [ ] **Support System:** Help center, email templates, WhatsApp business
- [ ] **Legal Final:** All licenses current, Terms/Privacy/Refund policies live

**Done when:** No P0 bugs, analytics tracking, support ready, legal complete

---

## Sprint 12: Production Launch (Weeks 25-26)

### Week 25
- [ ] **DNS Switch:** `indikart.store` → Vercel Production
- [ ] **SSL/HSTS/CSP:** A+ on SSL Labs, security headers
- [ ] **Monitoring Live:** Dashboards (Sentry, Logtail, Better Uptime, custom)
- [ ] **On-Call:** You + 1 backup (friend/contractor) — Week 1-2
- [ ] **Launch Communication:** Vendors, test buyers, social, email list

### Week 26
- [ ] **Go/No-Go Checklist:** All items ✅ (see below)
- [ ] **Launch Day:** Monitor every 30 min, rapid fix cycle
- [ ] **Post-Launch Triage:** Daily standup Week 1, bugs fixed < 24hrs
- [ ] **Celebrate:** 🎉

---

## Go/No-Go Launch Checklist

| Category | Item | Status |
|----------|------|--------|
| **Legal** | Pvt Ltd Incorporated | ⬜ |
| **Legal** | GST Registration Active | ⬜ |
| **Legal** | IEC Issued | ⬜ |
| **Legal** | AD Code Active | ⬜ |
| **Legal** | RCMC Obtained (if applicable) | ⬜ |
| **Payments** | Stripe Live Approved | ⬜ |
| **Payments** | Razorpay Live Approved | ⬜ |
| **Payments** | RazorpayX Payouts Tested | ⬜ |
| **Shipping** | Shiprocket Live Credentials | ⬜ |
| **Shipping** | ClickPost Backup Configured | ⬜ |
| **Compliance** | Commercial Invoice Validated | ⬜ |
| **Compliance** | HS Code DB > 95% Coverage | ⬜ |
| **Compliance** | GST Invoice Format CA-Approved | ⬜ |
| **Technical** | Load Test Passed (500 VU) | ⬜ |
| **Technical** | Security Audit Passed | ⬜ |
| **Technical** | Error Rate < 0.1% Staging | ⬜ |
| **Technical** | Soft Launch Orders Successful | ⬜ |
| **Ops** | Vendor Onboarding SOP | ⬜ |
| **Ops** | Order Operations SOP | ⬜ |
| **Ops** | Payout Operations SOP | ⬜ |
| **Ops** | Compliance/Shipping SOP | ⬜ |
| **Support** | Support Email + WhatsApp | ⬜ |
| **Support** | FAQ / Help Center Live | ⬜ |

---

## Solo Risk Mitigation

| Risk | Probability | Mitigation |
|------|-------------|------------|
| **Burnout** | High | Hard stop: 20 hrs/week max. One full weekend off/month. |
| **Medusa v2 Bugs** | Medium | Budget 4 hrs/week for debugging. Join Medusa Discord. |
| **Customs Complexity** | High | Start with PDF templates. Hire contractor ($1.5K) for v2 engine in Sprint 6. |
| **Payment Gateway Rejection** | Medium | Apply Week 1. All docs ready. Backup: PayPal Business. |
| **Legal Delays** | Medium | Use IndiaFilings (guaranteed). Parallel dev in test mode. |
| **Vendor Acquisition** | High | Start outreach Week 1. Target 5 by Sprint 4. |
| **Scope Creep** | High | **No new features after Sprint 8.** Bugs only. |
| **Single Point of Failure** | High | Document everything. Backup deploy keys. Friend with repo access. |

---

## Contractor Budget (Optional — $3K Total)

| Sprint | Role | Task | Budget |
|--------|------|------|--------|
| 6 | Backend | Customs engine v2 (EasyPost + DGFT) | $1,500 |
| 9 | Security | Penetration test + audit | $1,000 |
| 10 | QA | Mobile device testing (5 devices) | $500 |

---

## Tools for Solo Dev

| Purpose | Tool | Why |
|---------|------|-----|
| **Task Management** | Linear (free) | Sprint boards, cycles, GitHub sync |
| **Notes/Docs** | Notion (free) | SOPs, runbooks, vendor info, CA docs |
| **Time Tracking** | Toggl (free) | Ensure 20 hrs/week, identify leaks |
| **Design** | Figma (free) | Prototypes, component library |
| **API Testing** | Bruno (free) | Offline, Git-friendly, collections |
| **DB GUI** | TablePlus / DBeaver | Medusa DB inspection |
| **Monitoring** | Sentry (free tier) + Better Uptime (free) | Errors + uptime |
| **Analytics** | PostHog (self-hosted free) | Product analytics, funnels |

---

## Monthly Milestone Reviews

| Month | Review With | Metrics |
|-------|-------------|---------|
| **Month 1** | Self + CA | Legal filed, repo running, CI/CD green |
| **Month 2** | Self | Catalog + search working, admin CRUD |
| **Month 3** | 2-3 Friends | Storefront browse→cart works, i18n |
| **Month 4** | Self + CA | Checkout test mode, vendor portal MVP |
| **Month 5** | 1 Contractor | Shipping labels print, compliance docs generate |
| **Month 6** | 5 Vendors | Soft launch — 20 real orders |
| **Month 7** | Public | **LAUNCH** |

---

## Start This Week

**Monday:** Engage CA firm (IndiaFilings), submit director docs  
**Tuesday:** Create monorepo, Docker Compose, Medusa + Next.js  
**Wednesday:** Tailwind config, design tokens, Storybook  
**Thursday:** Core components (Button, Input, Card, Modal)  
**Friday:** CI/CD, Vercel + Railway staging deploy  
**Weekend:** Buy domains, Resend setup, plan Sprint 1 tasks in Linear

**You have everything in `/home/sant/projects/Indikart/`. Start building.** 🚀