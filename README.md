# BharatBazaar Global — Project Documentation

> **Single-source-of-truth** for building a cross-border Indian e-commerce marketplace (Export + Domestic).

---

## 📁 Documentation Index

| File | Purpose | Start Here? |
|------|---------|-------------|
| **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** | Vision, Business Model, Scope, Success Metrics | ✅ **Yes** |
| **[LEGAL_COMPLIANCE.md](LEGAL_COMPLIANCE.md)** | All Certificates, Approvals, Licenses, Timelines | ✅ **Yes** (Do First) |
| **[TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md)** | Stack, Data Models, APIs, Infrastructure, Security | ✅ **Yes** |
| **[FEATURE_SPEC.md](FEATURE_SPEC.md)** | Detailed Features: Storefront, Vendor Portal, Admin, Shipping, Payments, Compliance, SEO | ✅ **Yes** |
| **[DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md)** | 26-Week Sprint Plan, Team, Budget, Go/No-Go Checklist | ✅ **Yes** |
| **[VENDOR_ONBOARDING.md](VENDOR_ONBOARDING.md)** | Vendor Types, 7-Step Flow, Dashboard, Commissions, Payouts, Support | 📋 Reference |
| **[SHIPPING_LOGISTICS.md](SHIPPING_LOGISTICS.md)** | Unified Shipping Engine, Domestic + Intl, Labels, Tracking, Returns, Costs | 📋 Reference |
| **[PAYMENT_GATEWAYS.md](PAYMENT_GATEWAYS.md)** | Stripe (Global) + Razorpay (India) + RazorpayX (Payouts), COD, Refunds, Reconciliation | 📋 Reference |
| **[CUSTOMS_COMPLIANCE.md](CUSTOMS_COMPLIANCE.md)** | HS Codes, Commercial Invoice, Packing List, COO, Shipping Bill, BRC/FIRC, GST Refund | 📋 Reference |
| **[DEPLOYMENT_INFRASTRUCTURE.md](DEPLOYMENT_INFRASTRUCTURE.md)** | Vercel + Railway + Cloudflare R2, CI/CD, Monitoring, Security, DR | 📋 Reference |
| **[SEO_CONTENT_STRATEGY.md](SEO_CONTENT_STRATEGY.md)** | Keywords, Content Architecture, International SEO, Marketplace SEO, Production Workflow | 📋 Reference |
| **[AGENCY_BRIEF.md](AGENCY_BRIEF.md)** | **Give this to development agencies** — Scope, Stack, Milestones, Evaluation Criteria | 🤝 Share |

---

## 🚀 Quick Start: What to Do This Week

### 1. Legal (Critical Path — Start Today)
```
☐ Hire CA Firm (IndiaFilings / ClearTax / Local CA)
☐ Submit Director Docs for Pvt Ltd Incorporation
☐ Apply GST Registration
☐ Apply IEC (DGFT Online)
☐ Open Current Bank Account + Get AD Code
☐ Apply RCMC (if category needs it)
```
**Timeline:** 4-6 weeks | **Cost:** ~₹30-50k | **Blocks:** Real payments, Shipping labels, Customs filing

### 2. Technical (Parallel — Start This Week)
```
☐ Shortlist 3 Agencies (Use AGENCY_BRIEF.md)
☐ Technical Deep-Dive Calls (60 min each)
☐ Reference Checks (2 refs per agency)
☐ Select Agency → Sign Contract → Kickoff
```
**Agency Must Have:** Medusa v2 + Multi-Vendor + Multi-Currency + Stripe/Razorpay + Shiprocket + Indian GST

### 3. Vendor Acquisition (Parallel — Start This Week)
```
☐ Identify 50 Target Artisans/Brands (Handicrafts, Textiles, Spices, Ayurveda)
☐ Send Outreach (Template in VENDOR_ONBOARDING.md)
☐ Goal: 10 Signed + KYC Ready by Sprint 8 (Week 16)
```

### 4. Content & Brand (Parallel)
```
☐ Finalize Brand Name + Logo + Colors
☐ Product Photography Style Guide
☐ Crowdin Project Setup (Translations)
```

---

## 🎯 Phase 1 Goal (Month 4 / Week 16)

| Metric | Target |
|--------|--------|
| **Storefront Live** | Multi-currency, EN/HI, Checkout (Test Mode) |
| **Vendor Portal Live** | 10 Vendors Onboarded, Products Listed |
| **Orders Flowing** | 50 Test Orders (25 Domestic + 25 Export) |
| **Compliance Working** | Commercial Invoices Generated, GST Invoices Validated by CA |
| **Payouts Working** | RazorpayX Test Payouts to Vendor Bank Accounts |
| **Legal Ready** | Pvt Ltd, GST, IEC, AD Code, Bank Account — All Active |

---

## 💰 Budget Summary

| Category | USD | INR | Notes |
|----------|-----|-----|-------|
| **Agency Development** | $60,000 | ₹50L | 26 Weeks, 4-Person Team |
| **Infrastructure (6 mo)** | $3,000 | ₹2.5L | Vercel, Railway, DB, Redis, Search, R2 |
| **Third-Party APIs** | $4,000 | ₹3.3L | Stripe, Razorpay, Shiprocket, EasyPost, FX |
| **Legal/Compliance** | $1,500 | ₹1.2L | Incorp, IEC, RCMC, CA Retainer |
| **Design/Content** | $4,000 | ₹3.3L | UI/UX, Photography, Translations |
| **Buffer (15%)** | $9,000 | ₹7.5L | Scope Changes |
| **Total** | **~$81,500** | **~₹68L** | Within $50k+ if agency efficient |

---

## 🏗️ Tech Stack at a Glance

```
┌─────────────────────────────────────────────────────────────┐
│  STOREFRONT: Next.js 14 + TypeScript + Tailwind + next-intl │
│  BACKEND:    Medusa v2 (Node.js/TS) + PostgreSQL + Redis    │
│  SEARCH:     Meilisearch                                    │
│  PAYMENTS:   Stripe (Global) + Razorpay (India) + RazorpayX │
│  SHIPPING:   Shiprocket (Primary) + ClickPost (Backup)      │
│  CUSTOMS:    EasyPost + Custom PDF Templates                │
│  HOSTING:    Vercel (FE) + Railway (BE) + Cloudflare R2     │
│  MONITORING: Sentry + Logtail + Better Uptime               │
└─────────────────────────────────────────────────────────────┘
```

---

## 📋 Key Decisions Log

| Decision | Rationale | Document |
|----------|-----------|----------|
| **Medusa v2 over Shopify** | Multi-vendor + Export compliance + Ownership + Cost | TECHNICAL_ARCHITECTURE.md |
| **Dual Gateway (Stripe + Razorpay)** | Best global coverage + India-optimized (UPI/COD) + Vendor payouts | PAYMENT_GATEWAYS.md |
| **Shiprocket Primary** | 220+ countries, COD, Cheapest, API-first | SHIPPING_LOGISTICS.md |
| **DDP Model (Duties at Checkout)** | Transparency, No surprise fees, Higher conversion | FEATURE_SPEC.md |
| **Single Codebase (Domestic + Export)** | Unified catalog, Vendor dashboard, Shared compliance engine | PROJECT_OVERVIEW.md |
| **PWA not Native App** | Faster launch, Lower cost, SEO-friendly, Installable | TECHNICAL_ARCHITECTURE.md |

---

## ⚠️ Top Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| **Legal Delays (IEC/GST/AD Code)** | Start Week 1; Use IndiaFilings (guaranteed); Parallel dev in test mode |
| **Medusa v2 Marketplace Bugs** | Weekly Discord sync; Custom module fallback budgeted |
| **Payment Gateway Rejection** | Apply Week 1; All docs ready; Backup: PayPal Business |
| **Vendor Acquisition Slow** | Start outreach Week 1; Target clusters; 50 contacted → 10 signed |
| **Shiprocket API Downtime** | ClickPost as Intl primary; Circuit breakers; Manual label SOP |

---

## 🤝 For Agencies

**Start with:** [AGENCY_BRIEF.md](AGENCY_BRIEF.md) — Contains full scope, stack, milestones, evaluation criteria, and questions you must answer.

**Required Experience:** Medusa v2 + Multi-Vendor + Multi-Currency + Stripe/Razorpay + Shiprocket + Indian GST Compliance.

---

## 📞 Contact

**Project Owner:** [Your Name]  
**Email:** [your@email.com]  
**WhatsApp:** [+91-XXXXXXXXXX]  
**Timezone:** IST (UTC+5:30)

---

## 📄 License

All documentation in this repository is proprietary to BharatBazaar Global.  
Code developed by agency: **Client owns all IP** (MIT/Apache 2.0 for open-source components).

---

*Last Updated: December 2026 | Version 1.0*