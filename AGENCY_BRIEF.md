# Agency Brief: BharatBazaar Global E-Commerce Platform

> **Share this with shortlisted agencies.** They should respond with: relevant experience, team composition, timeline, cost, and references.

---

## Project Summary

| Field | Detail |
|-------|--------|
| **Project Name** | BharatBazaar Global |
| **Type** | Cross-border e-commerce marketplace (Export + Domestic India) |
| **Model** | Hybrid: Own inventory (30%) + Dropship (40%) + Marketplace vendors (30%) |
| **Target Launch** | 6 months (26 weeks) |
| **Budget** | $50k-70k (₹42-58L) for development |
| **Team** | No internal dev team — Fully managed by agency |
| **Legal Entity** | New Pvt Ltd (incorporation in progress) |
| **Current Stage** | Pre-development (Planning complete, Legal parallel) |

---

## What We're Building

A **unified platform** where global buyers and Indian buyers purchase authentic Indian products from verified artisans/brands, with **automated export compliance** (customs docs, HS codes, GST refunds) built-in — not bolted on.

### Two Markets, One Platform
| Global (Export) | India (Domestic) |
|-----------------|------------------|
| 15+ currencies, DDP pricing | INR only, Tax-inclusive MRP |
| Duties/taxes at checkout | COD, UPI, NetBanking |
| 3-7 day express shipping | 1-3 day delivery |
| Commercial Invoice, COO, Shipping Bill | GST Invoice, E-Way Bill |
| Stripe (Cards, Wallets, Local methods) | Razorpay (UPI, Cards, COD) |

---

## Technical Requirements (Non-Negotiable)

### Stack (Decided)
| Layer | Technology | Reason |
|-------|------------|--------|
| **Backend** | **Medusa v2** (Node.js/TypeScript) | Headless, multi-vendor, extensible, no license fees |
| **Frontend** | **Next.js 14** (App Router, TypeScript) | SSR/ISR, i18n, PWA, Vercel deployment |
| **Database** | **PostgreSQL** (Primary + Read Replica) | ACID, JSONB, Medusa native |
| **Cache/Queue** | **Redis** (Sessions, BullMQ) | Performance, Background jobs |
| **Search** | **Meilisearch** | Typo-tolerant, Faceted, Indian language synonyms |
| **Payments** | **Stripe** (Global) + **Razorpay/RazorpayX** (India + Payouts) | Best coverage, India-optimized |
| **Shipping** | **Shiprocket** (Primary) + **ClickPost** (Backup/Intl) | 220+ countries, COD, API-first |
| **Customs Docs** | **EasyPost** / Custom PDF | Commercial Invoice, Packing List, COO |
| **Hosting** | **Vercel** (FE) + **Railway/Render** (BE) | Managed, Scalable, Cost-effective |
| **Assets** | **Cloudflare R2** + CDN | S3-compatible, Cheap, Fast |
| **Monitoring** | **Sentry** + **Logtail** + **Better Uptime** | Errors, Logs, Uptime |

### Core Modules Required
1. **Multi-Currency Storefront** (15 currencies, Auto-FX, Tax-inclusive/exclusive)
2. **Internationalization** (EN, HI + 6 Indian languages + DE, FR, ES, AR)
3. **Vendor Portal** (Onboarding, KYC, Catalog, Orders, Payouts)
4. **Unified Order Management** (Domestic + Export logic split)
5. **Export Compliance Engine** (HS Codes, Commercial Invoice, Packing List, COO, Shipping Bill Data)
6. **Shipping Orchestration** (Rate calc, Label gen, Tracking, Manifest, Returns)
7. **Vendor Payouts** (RazorpayX, Commission, TDS 194J, Form 16A)
8. **Admin Dashboard** (Orders, Vendors, Payouts, Content, Reports, GST Data Export)
9. **GST Compliance** (Zero-rated export invoices, GSTR-1/3B data, RFD-01 prep)
10. **PWA** (Installable, Offline cart, Push notifications)

---

## Scope: Phase 1 (Months 1-4 / 16 Weeks)

### Must Have (Launch Blockers)
| Feature | Acceptance Criteria |
|---------|---------------------|
| **Storefront** | Browse, Search, Cart, Checkout (Stripe Global + Razorpay India + COD), Multi-currency, EN/HI |
| **Vendor Portal** | Register → KYC (GSTIN verify, Bank penny drop) → Add Products → See Orders → Get Paid |
| **Product Catalog** | HS Code validation, GST rates, Weight/Dims, Multi-currency pricing, Export/Domestic flags |
| **Orders** | Unified flow, Vendor split, Export docs auto-gen, GST invoices (Domestic + Zero-rated Export) |
| **Shipping** | Shiprocket rates/labels/tracking (Domestic + Intl), COD, Manifest, Pincode serviceability |
| **Customs Docs** | Commercial Invoice, Packing List per export shipment (PDF, accurate data) |
| **Payouts** | Weekly/Biweekly, RazorpayX, Commission calc, TDS deduction, Form 16A quarterly |
| **Admin** | Order ops, Vendor mgmt, Payout runs, Content CMS, Basic Analytics |
| **Legal/Compliance** | GST Invoice format (CA validated), RFD-01 data export, TCS/TCS tracking |
| **Performance** | LCP < 2.5s, API p95 < 500ms, 99.9% uptime |

### Should Have (Month 3-4)
- Regional Indian languages (TA, TE, KA, ML, BN, GU, MR, PA)
- ClickPost integration (Backup shipping)
- Certificate of Origin generation
- Vendor Bulk Import (CSV)
- Advanced Search (Meilisearch: Facets, Synonyms, Typo tolerance)
- Automated GST Return Data Export (GSTR-1, GSTR-3B)
- Return/Refund Workflow (Buyer + Vendor)
- Email/SMS/WhatsApp Notifications (Template engine)

### Out of Scope (Phase 1)
- B2B Wholesale Portal (Net terms, Bulk pricing)
- Mobile Native Apps (PWA only)
- Multi-Warehouse Inventory Allocation
- AI Recommendations
- Loyalty/Rewards Program
- Affiliate/Referral System

---

## Deliverables & Milestones

| Milestone | Week | Deliverable | Payment |
|-----------|------|-------------|---------|
| **M1: Foundation** | 2 | Repo, CI/CD, Medusa+Next.js running, Design System, Staging env | 10% |
| **M2: Core Catalog** | 4 | Products, Variants, Categories, HS Codes, Search, Multi-currency API | 15% |
| **M3: Storefront v1** | 6 | PDP, PLP, Cart, Checkout (Test payments), i18n (EN/HI), PWA | 15% |
| **M4: Vendor Portal v1** | 8 | Onboarding, KYC, Catalog Mgmt, Orders View, Commission Agreement | 15% |
| **M5: Orders & Payments** | 10 | Unified Orders, Stripe Live, Razorpay Live, COD, Webhooks, Invoices | 15% |
| **M6: Shipping** | 12 | Shiprocket Integration (Rates, Labels, Tracking, Manifest, COD Reconcile) | 10% |
| **M7: Export Compliance** | 14 | HS Codes, Commercial Invoice, Packing List, COO, Shipping Bill Data | 10% |
| **M8: Vendor Payouts** | 16 | RazorpayX, Commission, TDS, Form 16A, Payout Dashboard | 10% |
| **Launch Prep** | 20 | Admin Dashboard, GST Reports, Hardening, Load Test, Security Audit | Included |
| **Soft Launch** | 22 | 10 Vendors, 50 Test Orders (Domestic + Export), Feedback Iteration | Included |
| **Production Launch** | 26 | Go-Live, Monitoring, Support Handover, Documentation | Included |

---

## Team Composition (Agency Provides)

| Role | Allocation | Key Skills |
|------|------------|------------|
| **Technical Lead / Architect** | 50% | Medusa v2, Node.js, System Design, Integrations |
| **Frontend Engineer (Next.js)** | 100% | Next.js 14, React, TypeScript, Tailwind, i18n, PWA |
| **Backend Engineer (Medusa)** | 100% | Medusa v2 Modules, PostgreSQL, Redis, BullMQ, Payment/Shipping APIs |
| **QA / DevOps (Part-time)** | 30% | Playwright, k6, Railway/Vercel, Sentry, CI/CD |
| **Project Manager** | 20% | Agile, Client Communication, Timeline Management |

**You (Client) Provide:** Product Decisions, Legal Coordination, Vendor Acquisition, Content, CA/Compliance Review

---

## Evaluation Criteria (For Agency Selection)

### Mandatory Experience (Must Demonstrate)
| Requirement | Proof Required |
|-------------|----------------|
| **Medusa v2 Production Project** | Live URL + GitHub (private OK) + Architecture Walkthrough |
| **Multi-Vendor Marketplace** | Vendor onboarding, Split orders, Commission, Payouts |
| **Multi-Currency + i18n** | 5+ currencies, 3+ languages, RTL support |
| **Stripe + Razorpay Integration** | Live payment flows, Webhooks, Refunds, COD |
| **Shiprocket / ClickPost Integration** | Rate calc, Label gen, Tracking, Manifest |
| **Indian GST Compliance** | Invoice generation, GSTR-1/3B data, Export zero-rating |
| **Export/Customs Automation** | Commercial Invoice, HS Codes, Shipping Bill data |

### Strongly Preferred
- Indian Export/E-commerce Domain Experience
- RazorpayX Payouts Implementation
- Meilisearch at Scale (>10k products)
- Crowdin/Translation Workflow
- DPDP/GDPR Compliance Implementation

### Reference Checks Required
- 2 Indian Export E-commerce Clients (Contact for 15-min call)
- 1 Medusa v2 Project Reference
- 1 Multi-Currency Project Reference

---

## Budget Breakdown (Indicative)

| Phase | Weeks | Cost (USD) | Cost (INR) |
|-------|-------|------------|------------|
| Foundation | 1-2 | $3,000 | ₹2.5L |
| Core Catalog | 3-4 | $5,000 | ₹4.2L |
| Storefront | 5-6 | $8,000 | ₹6.7L |
| Vendor Portal | 7-8 | $7,000 | ₹5.8L |
| Orders/Payments | 9-10 | $6,000 | ₹5.0L |
| Shipping | 11-12 | $5,000 | ₹4.2L |
| Export Compliance | 13-14 | $6,000 | ₹5.0L |
| Vendor Payouts | 15-16 | $4,000 | ₹3.3L |
| Admin Dashboard | 17-18 | $5,000 | ₹4.2L |
| India Features | 19-20 | $4,000 | ₹3.3L |
| Hardening/Launch | 21-26 | $7,000 | ₹5.8L |
| **Total** | **26** | **$60,000** | **₹50L** |

**Payment Terms:** Milestone-based (see Deliverables table). 10% holdback until 30 days post-launch.

---

## What We Provide (Client Side)

| Asset | Timeline |
|-------|----------|
| **Legal Entity** (Pvt Ltd, GST, IEC, AD Code, Bank Account) | Week 1-6 (Parallel) |
| **Payment Gateway Approvals** (Stripe, Razorpay, RazorpayX) | Week 4-8 |
| **Shipping Accounts** (Shiprocket, ClickPost) | Week 6-8 |
| **Vendor Pipeline** (50+ signed artisans/brands) | Week 1-12 |
| **Product Data** (200+ SKUs with images, HS codes, descriptions) | Week 4-12 |
| **Content** (Category intros, Artisan stories, Blog posts) | Week 8-20 |
| **Translations** (HI + 6 Regional via Crowdin) | Week 10-20 |
| **CA/Compliance Review** (Invoice formats, GST reports) | Week 10-16 |
| **Brand Assets** (Logo, Colors, Fonts, Photography) | Week 1-4 |

---

## Risks & Mitigations (Shared)

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Medusa v2 Marketplace Module Bugs | Medium | High | Weekly Medusa Discord sync; Custom module fallback |
| Stripe/Razorpay Approval Delays | Medium | High | Apply Week 1; Prepare all docs; Backup: PayPal |
| CA/GST/IEC Delays | Medium | High | Use IndiaFilings/ClearTax (guaranteed timelines) |
| Vendor Acquisition Slow | High | Medium | Start outreach Week 1; Target 50 by Sprint 8 |
| Shiprocket API Instability | High | Medium | ClickPost as primary for Intl; Circuit breakers |
| FX Rate API Failure | Low | Medium | 24h Cache + RBI Fallback |
| Key Agency Person Leaves | Low | High | Contract: Knowledge transfer clause; Docs mandatory |

---

## Next Steps

1. **Agency Reviews This Brief** → Confirms fit & capacity
2. **Agency Submits Proposal** (By [Date]): Team, Timeline, Cost, References, Questions
3. **Client Shortlists 3 Agencies** → 60-min Technical Deep-Dive Calls
4. **Reference Checks** (Client calls 2 refs per agency)
5. **Final Selection** → Contract Negotiation → Kickoff Week 1

---

## Questions for Agency (Must Answer in Proposal)

1. **Medusa v2 Stability:** What's your assessment of marketplace module readiness? Any workarounds needed?
2. **Vendor Payouts:** RazorpayX vs Stripe Connect for future international vendors?
3. **Search Scale:** Meilisearch vs Algolia for 10k+ SKUs with Indian synonyms?
4. **Customs Automation:** EasyPost vs Custom PDF generation for Commercial Invoices?
5. **Multi-Warehouse:** When to add inventory allocation logic? (v1: Single origin/vendor)
6. **Team Availability:** Can you commit the stated team for 6 months full-time?
7. **Communication:** Weekly demo? Slack channel? Sprint planning attendance?
8. **Post-Launch Support:** 30-day warranty? Retainer terms?
9. **IP Ownership:** Confirm all code, configs, schemas owned by client (MIT/Apache 2.0)?
10. **Security:** Penetration test included? Dependency scanning in CI?

---

## Contact

**Client:** [Your Name]  
**Email:** [your@email.com]  
**Phone/WhatsApp:** [+91-XXXXXXXXXX]  
**Preferred Call Times:** [IST windows]

**Attachments:**
- PROJECT_OVERVIEW.md
- TECHNICAL_ARCHITECTURE.md
- FEATURE_SPEC.md
- DEVELOPMENT_ROADMAP.md
- VENDOR_ONBOARDING.md
- SHIPPING_LOGISTICS.md
- PAYMENT_GATEWAYS.md
- CUSTOMS_COMPLIANCE.md
- DEPLOYMENT_INFRASTRUCTURE.md
- SEO_CONTENT_STRATEGY.md
- LEGAL_COMPLIANCE.md