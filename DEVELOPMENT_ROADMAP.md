# Development Roadmap (6 Months / 26 Weeks)

> **Parallel Tracks:** Legal (Week 1-6) + Technical (Week 1-26)
> **Team:** 1 TL, 2 FE, 1 BE, 0.5 QA, 0.5 DevOps (Agency)
> **Methodology:** 2-week sprints, trunk-based, demo every Friday

---

## Sprint Overview

| Sprint | Weeks | Theme | Key Deliverable |
|--------|-------|-------|-----------------|
| **Sprint 0** | 1-2 | Foundation | Repo, CI/CD, Medusa + Next.js running, Design system |
| **Sprint 1** | 3-4 | Core Catalog | Products, Variants, Categories, Search, Multi-currency |
| **Sprint 2** | 5-6 | Storefront v1 | PDP, PLP, Cart, Checkout (Stripe test), i18n (EN/HI) |
| **Sprint 3** | 7-8 | Vendor Portal v1 | Onboarding, KYC, Catalog mgmt, Orders view |
| **Sprint 4** | 9-10 | Orders & Payments | Unified orders, Razorpay India, COD, Webhooks |
| **Sprint 5** | 11-12 | Shipping Integration | Shiprocket rates/labels/tracking, Domestic + Intl |
| **Sprint 6** | 13-14 | Export Compliance | HS codes, Commercial invoice, Packing list, COO |
| **Sprint 7** | 15-16 | Vendor Payouts | RazorpayX, Commission, TDS, Form 16A |
| **Sprint 8** | 17-18 | Admin Dashboard | Order ops, Vendor mgmt, Reports, Content CMS |
| **Sprint 9** | 19-20 | India Specifics | GST invoices, E-way bill, Regional languages, UPI |
| **Sprint 10** | 21-22 | Hardening | Load test, Security audit, Error tracking, SOP docs |
| **Sprint 11** | 23-24 | Soft Launch | 10 vendors, 50 test orders (domestic + export) |
| **Sprint 12** | 25-26 | Production Launch | Go-live, Monitoring, Support handover |

---

## Detailed Sprint Plans

### Sprint 0: Foundation (Weeks 1-2)
**Goal:** Running dev environment, CI/CD, design tokens

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Repo setup (monorepo: apps/storefront, apps/admin, packages/medusa) | TL | 1 | `npm run dev` starts all apps |
| Medusa v2 install + PostgreSQL + Redis (Docker Compose) | BE | 2 | `medusa develop` works |
| Next.js 14 (App Router) + TypeScript + Tailwind | FE | 2 | Storefront renders homepage |
| Vercel + Railway staging environments | DevOps | 2 | `staging.bharatbazaar.com` live |
| CI/CD: Lint, Typecheck, Unit, E2E, Deploy | DevOps | 2 | PR checks pass, auto-deploy staging |
| Design System: Colors, Typography, Components (Button, Input, Card, Modal) | FE | 3 | Storybook deployed, 20+ components |
| Medusa Admin customization (branding, vendor role) | BE | 2 | Admin accessible at `/app` |
| **Legal Parallel:** Engage CA, submit incorporation docs | You | — | Incorporation filed |

---

### Sprint 1: Core Catalog (Weeks 3-4)
**Goal:** Product data model, search, multi-currency pricing

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Extend Medusa Product: `is_exportable`, `is_domestic`, `hs_code`, `origin_country` | BE | 2 | Migration runs, API returns fields |
| Product Variant: weight, dimensions, multi-currency prices | BE | 2 | Variant API supports 15 currencies |
| Category tree + attributes (dynamic per category) | BE | 2 | Nested categories, attribute API |
| Meilisearch setup + sync (products, variants, categories) | BE | 2 | Search returns <100ms, facets work |
| HS Code master table (8-digit, descriptions, GST rates) | BE | 1 | Seeded with 5000+ codes |
| Admin: Product CRUD with compliance fields | FE | 3 | Create/edit product with HS code validator |
| PriceSet API: Tax-inclusive (India) vs Tax-exclusive (Export) | BE | 2 | Correct prices returned per region |
| FX Rate Service: Daily cron (CurrencyLayer → DB) | BE | 1 | Rates updated daily, fallback to cache |
| **Legal Parallel:** GST registration, IEC application | You/CA | — | GST ARN, IEC submitted |

---

### Sprint 2: Storefront v1 (Weeks 5-6)
**Goal:** Buyer-facing shop with cart + checkout (test mode)

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Homepage: Hero, Featured categories, Trust badges | FE | 2 | Responsive, LCP <2.5s |
| PLP: Grid, Filters (category, price, ships-to, COD), Sort, Pagination | FE | 3 | Meilisearch powered, URL state |
| PDP: Gallery, Variants, Price (multi-currency), Shipping estimator, Add to cart | FE | 3 | Landed cost shown for export |
| Cart: Persistent (localStorage + server), Quantity, Remove, Promo code | FE | 2 | Survives refresh, syncs on login |
| Checkout (Stepper): Address → Shipping → Payment → Review | FE | 4 | Stripe Elements (test), Razorpay (test) |
| Address Autocomplete (Google Places / Mapbox) | FE | 1 | Works for India + Global |
| Multi-currency: Switcher in header, Persists, Updates prices | FE | 2 | 15 currencies, INR default for India |
| i18n: English + Hindi (next-intl, Crowdin sync) | FE | 2 | All strings externalized, RTL ready |
| PWA: Manifest, Service Worker (offline cart) | FE | 1 | Installable, cached assets |
| **Legal Parallel:** IEC received, Bank account + AD Code | You/Bank | — | AD Code active |

---

### Sprint 3: Vendor Portal v1 (Weeks 7-8)
**Goal:** Vendors can onboard, add products, see orders

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Vendor Registration Flow (Medusa User + Vendor Entity) | BE | 2 | API: register, verify email, KYC upload |
| KYC Upload: GST cert, PAN, Cheque, Signatory ID (S3/R2) | BE | 2 | Presigned URLs, file validation |
| GSTIN Verification (GSP API integration) | BE | 2 | Auto-fetch legal name, status, composition check |
| Bank Account: Penny drop (RazorpayX) | BE | 1 | Verified account linked to vendor |
| Commission Agreement: Digital sign (checkbox + IP log) | BE | 1 | Stored with timestamp |
| Vendor Dashboard: Overview, Products, Orders, Payouts | FE | 4 | Role-based (vendor only sees own data) |
| Product Creator Wizard (7 steps) | FE | 4 | Validation at each step, draft save |
| Bulk Import: CSV Template + Validation + Preview | FE | 2 | 1000 rows < 30s, error report |
| Order View: Filter Export/Domestic, Print Packing Slip | FE | 2 | Export orders show customs docs buttons |
| **Legal Parallel:** Stripe + Razorpay applications submitted | You | — | Applications in review |

---

### Sprint 4: Orders & Payments (Weeks 9-10)
**Goal:** End-to-end order flow with real payments (test cards)

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Order Entity: Unified (items, vendor split, export/domestic flags) | BE | 2 | Migration, indexes on customer, vendor, status |
| Cart → Order Conversion (Medusa workflow) | BE | 2 | Atomic, idempotent, emits events |
| Stripe Integration: PaymentIntent, Webhooks, Refunds | BE | 3 | Test cards work, 3DS handled |
| Razorpay Integration: Checkout, Webhooks, Refunds, COD | BE | 3 | UPI, Card, NetBanking, COD flow |
| Payment Collection: Multi-provider, Partial capture | BE | 2 | Supports split payments future |
| Order Status Machine: pending→confirmed→processing→shipped→delivered | BE | 2 | Events emitted at each transition |
| Email/SMS Templates (Order confirmed, Shipped, Delivered) | FE | 2 | MJML templates, multi-language |
| Invoice Generation: GST (Domestic) + Commercial (Export) | BE | 2 | PDF download, auto-email |
| **Legal Parallel:** Stripe/Razorpay production approval | You | — | Live credentials received |

---

### Sprint 5: Shipping Integration (Weeks 11-12)
**Goal:** Real-time rates, label printing, tracking

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Shiprocket API Client: Auth, Rate, Label, Track, Manifest, Cancel | BE | 3 | Wrapper with retry, error mapping |
| Shipping Profile CRUD (Admin) | FE | 2 | Zones, Methods, Provider config |
| Rate Calculator: Vendor origin → Buyer destination | BE | 2 | Aggregates multi-vendor cart |
| Label Generation: Auto on payment capture | BE | 2 | Background job, PDF stored, webhook |
| Manifest Generation: Bulk for courier pickup | BE | 1 | Daily cron, PDF + CSV |
| Tracking Sync: Webhook + Polling fallback | BE | 2 | Updates shipment status in real-time |
| Buyer Tracking Page: Timeline, Map, Estimated delivery | FE | 2 | Public link (no auth) |
| Vendor Label Print: Portal button → PDF | FE | 1 | Thermal printer friendly (4x6) |
| COD Remittance: Shiprocket COD reconciliation | BE | 1 | Weekly matching report |

---

### Sprint 6: Export Compliance (Weeks 13-14)
**Goal:** Automated customs documents for every export order

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Commercial Invoice Generator (EasyPost template) | BE | 3 | PDF with all customs fields, HS codes, values |
| Packing List Generator | BE | 1 | Weights, dims, package count |
| Certificate of Origin (Chamber template) | BE | 2 | Only for countries requiring it |
| HS Code Validation: DGFT restricted items check | BE | 1 | Blocks restricted on product create |
| Export Order Details Page (Admin + Vendor) | FE | 2 | All docs downloadable, status badges |
| Shipping Bill Data Export (ICEGATE format) | BE | 2 | JSON → CA template |
| BRC/FIRC Tracking: Payment receipt matching | BE | 2 | Links export order to bank receipt |
| Duty Calculator: Destination country rates per HS code | BE | 2 | 50+ countries, quarterly update |
| Landed Cost Display: Product + Shipping + Duties + Taxes | FE | 1 | Shown at checkout, no surprises |

---

### Sprint 7: Vendor Payouts (Weeks 15-16)
**Goal:** Automated, compliant vendor settlements

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Payout Calculation Engine: Per vendor, per schedule | BE | 3 | Commission, shipping charges, fees, TDS |
| TDS Deduction: 10% (194J), Form 16A generation | BE | 2 | Quarterly bulk Form 16A PDF |
| RazorpayX Integration: Contact, Fund Account, Payout | BE | 3 | Bulk payout API, webhook handling |
| Payout Schedule: Weekly/Biweekly/Monthly per vendor | BE | 1 | Configurable, manual override |
| Vendor Payout Dashboard: Pending, Processing, Failed, History | FE | 2 | Downloadable statements |
| Failed Payout Retry: 3x auto, then admin alert | BE | 1 | Exponential backoff |
| Payout Reconciliation: Bank statement matching | BE | 1 | Monthly report for finance |
| TCS Collection (1% on marketplace): Remittance tracking | BE | 1 | Quarterly 27EQ data |

---

### Sprint 8: Admin Dashboard (Weeks 17-18)
**Goal:** Operations team can run the business

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Order Management: List, Filter, Detail, Actions | FE | 3 | Bulk status update, Print labels, Export CSV |
| Vendor Management: List, KYC Review, Commission Edit | FE | 2 | Approve/Reject KYC with notes |
| Payout Management: Schedule Run, Retry Failed, Reports | FE | 2 | One-click payout run |
| Content CMS: Pages, Banners, Menus, SEO fields | FE | 3 | Multi-language, Preview mode |
| Analytics Dashboard: Revenue, Orders, AOV, Conversion | FE | 3 | Charts (Recharts), Date ranges, Export |
| Export Compliance Dashboard: Shipping bills, Refunds, Docs | FE | 2 | Search by date, vendor, country |
| GST Return Data Export: GSTR-1 (B2B, B2C, Export), GSTR-3B | BE | 2 | JSON/Excel per CA format |
| Audit Log: All admin actions, Payouts, Compliance events | BE | 1 | Immutable, searchable |

---

### Sprint 9: India Specifics (Weeks 19-20)
**Goal:** Domestic market excellence

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| GST Invoice: B2B (GSTIN), B2C, Export (zero-rated) | BE | 2 | Auto-generated, IRN ready (e-invoice) |
| E-Way Bill Generation (if value >₹50k, interstate) | BE | 2 | NIC API integration |
| Regional Languages: TA, TE, KA, ML, BN, GU, MR, PA | FE | 3 | Crowdin keys, font loading, RTL test |
| UPI Deep Links / QR Codes (Razorpay) | FE | 1 | Works on mobile browser |
| COD Confirmation Flow (OTP / IVR) | BE | 2 | Reduces RTO |
| Pincode Serviceability Check (Shiprocket) | FE | 1 | PDP + Checkout |
| Free Shipping Threshold (Configurable) | BE | 1 | Cart promotion rule |
| Festive/Seasonal Banners (Admin CMS) | FE | 1 | Scheduled publish |
| **Legal Parallel:** RCMC obtained (if category needs) | You | — | Certificate in hand |

---

### Sprint 10: Hardening (Weeks 21-22)
**Goal:** Production-ready stability

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Load Testing: k6 (1000 VU, 10 min) | QA | 3 | p95 < 500ms, 0% errors |
| Security Audit: OWASP Top 10, Dependency scan | QA | 3 | Critical/High = 0 |
| Error Tracking: Sentry (FE + BE), Alert rules | DevOps | 1 | Slack alerts on error spike |
| Logging: Structured JSON, Correlation IDs | BE | 1 | Searchable in Logtail/Datadog |
| Database: Indexes, Connection pooling, Read replica | BE | 2 | Query plans < 10ms |
| Cache Strategy: Redis (sessions, cart, rates, FX) | BE | 2 | Hit rate > 90% |
| Backup/Restore Test: PG dump + restore staging | DevOps | 1 | RTO < 1hr, RPO < 15min |
| Disaster Runbook: Written, Reviewed | TL | 1 | Documented in Notion |
| SOP Docs: Order ops, Vendor onboarding, Payouts, Compliance | TL | 2 | Shared with team |

---

### Sprint 11: Soft Launch (Weeks 23-24)
**Goal:** Real transactions with friendly users

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| Recruit 10 Vendors (Handicrafts, Textiles, Spices, Ayurveda) | You | — | Signed agreements, KYC done |
| Load 200 Products (50 export-ready, 50 domestic) | You + Vendors | — | Images, HS codes, prices |
| Test Orders: 20 Domestic (COD + Prepaid) | You + Team | 3 | Full flow: Order → Ship → Deliver → Payout |
| Test Orders: 10 Export (US, UAE, UK, Germany) | You + Team | 3 | Full flow: Order → Docs → Ship → Clear → Deliver |
| Monitor: Error rates, Payout success, Shipping exceptions | TL | Daily | Zero critical bugs |
| Vendor Feedback Sessions | You | 2 | Iterate portal UX |
| Buyer Feedback (NPS, usability) | You | 2 | Iterate storefront |
| **Legal Parallel:** All licenses in place | You | — | Ready for scale |

---

### Sprint 12: Production Launch (Weeks 25-26)
**Goal:** Public launch

| Task | Owner | Days | Definition of Done |
|------|-------|------|-------------------|
| DNS Switch: `bharatbazaar.com` → Vercel Production | DevOps | 1 | Zero downtime |
| SSL, HSTS, CSP Headers | DevOps | 1 | A+ on SSL Labs |
| Monitoring Dashboards Live (Datadog/Grafana) | DevOps | 1 | All sprint 10 metrics |
| On-Call Rotation: TL + BE (Week 1-2) | TL | — | Schedule shared |
| Launch Communication: Vendors, Buyers, Press | You | 1 | Email, Social, WhatsApp |
| Post-Launch Triage (Daily standup Week 1) | TL | Daily | Bugs fixed < 24h |
| **Go/No-Go Checklist** | TL | 1 | All items ✅ |

---

## Go/No-Go Launch Checklist

| Category | Item | Status |
|----------|------|--------|
| **Legal** | Pvt Ltd Incorporated | ⬜ |
| **Legal** | GST Registration Active | ⬜ |
| **Legal** | IEC Issued | ⬜ |
| **Legal** | AD Code Active (Bank Confirmation) | ⬜ |
| **Legal** | RCMC Obtained (if applicable) | ⬜ |
| **Legal** | Category Licenses (FSSAI/AYUSH/etc.) | ⬜ |
| **Payments** | Stripe Live Mode Approved | ⬜ |
| **Payments** | Razorpay Live Mode Approved | ⬜ |
| **Payments** | RazorpayX Payouts Tested | ⬜ |
| **Shipping** | Shiprocket Live Credentials | ⬜ |
| **Shipping** | ClickPost Backup Configured | ⬜ |
| **Compliance** | Commercial Invoice Template Validated | ⬜ |
| **Compliance** | HS Code Database > 95% coverage | ⬜ |
| **Compliance** | GST Invoice Format Validated by CA | ⬜ |
| **Technical** | Load Test Passed (1000 VU) | ⬜ |
| **Technical** | Security Audit Passed | ⬜ |
| **Technical** | Error Rate < 0.1% in Staging | ⬜ |
| **Technical** | All Sprint 11 Soft Launch Orders Successful | ⬜ |
| **Operations** | Vendor Onboarding SOP Documented | ⬜ |
| **Operations** | Order Operations SOP Documented | ⬜ |
| **Operations** | Payout Operations SOP Documented | ⬜ |
| **Operations** | Compliance/Shipping SOP Documented | ⬜ |
| **Support** | Support Email + Phone Configured | ⬜ |
| **Support** | FAQ / Help Center Published | ⬜ |

---

## Budget Tracking (Agency)

| Phase | Sprint Range | Estimated Cost | Payment Milestone |
|-------|--------------|----------------|-------------------|
| Foundation | 0 | $3,000 | Onboarding (Week 1) |
| Core Catalog | 1 | $5,000 | Sprint 1 Demo |
| Storefront | 2 | $8,000 | Sprint 2 Demo |
| Vendor Portal | 3 | $7,000 | Sprint 3 Demo |
| Orders/Payments | 4 | $6,000 | Sprint 4 Demo |
| Shipping | 5 | $5,000 | Sprint 5 Demo |
| Export Compliance | 6 | $6,000 | Sprint 6 Demo |
| Vendor Payouts | 7 | $4,000 | Sprint 7 Demo |
| Admin Dashboard | 8 | $5,000 | Sprint 8 Demo |
| India Features | 9 | $4,000 | Sprint 9 Demo |
| Hardening | 10 | $4,000 | Sprint 10 Report |
| Soft Launch | 11 | $3,000 | Sprint 11 Sign-off |
| Launch | 12 | $3,000 | Go-Live |
| **Total** | | **$63,000** | ~₹52L |

> **Buffer:** $7,000 (10%) for scope changes → Total ~$70k (₹58L) within your $50k+ budget if agency is efficient.

---

## Risk Register

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Medusa v2 marketplace module unstable | Medium | High | Weekly sync with Medusa Discord; fallback: custom vendor module |
| Shiprocket API rate limits / downtime | High | Medium | ClickPost as primary for intl; Shiprocket for domestic |
| Stripe/Razorpay approval delays | Medium | High | Apply Week 1; prepare all docs in advance |
| CA delays on incorporation/GST/IEC | Medium | High | Use IndiaFilings/ClearTax (guaranteed timelines) |
| Vendor acquisition slower than planned | High | Medium | Start outreach Week 1; target 50 signed by Sprint 8 |
| FX rate API failure | Low | Medium | Cache 24h; fallback to RBI reference rate |
| Customs regulation changes | Low | High | Subscribe to DGFT/CBIC notifications; quarterly HS code review |
| Key agency person leaves | Low | High | Contract: knowledge transfer clause; documentation mandatory |