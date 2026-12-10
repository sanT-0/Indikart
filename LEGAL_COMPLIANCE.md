# Legal & Compliance Checklist

> **Rule:** You can build in parallel, but **cannot go live** until Critical Path items are complete.

---

## Critical Path (Blocks Launch) — Do First

| # | Requirement | Authority | Timeline | Est. Cost | Status | Notes |
|---|-------------|-----------|----------|-----------|--------|-------|
| 1 | **Private Limited Company** (recommended over LLP) | MCA | 2-3 weeks | ₹15-25k | ⬜ | Required for Stripe, IEC, investor trust |
| 2 | **PAN & TAN** | Income Tax | Auto with incorp. | Included | ⬜ | TAN needed for TDS on vendor payouts |
| 3 | **GST Registration** (Regular, not Composition) | GSTN | 1-2 weeks | Free | ⬜ | Mandatory for export invoices (zero-rated) |
| 4 | **IEC (Import Export Code)** | DGFT | 1 week | ₹500 | ⬜ | **Mandatory** for any export shipment |
| 5 | **AD Code (Authorised Dealer Code)** | Your Bank | 1 week | Bank charges | ⬜ | Required to receive foreign currency |
| 6 | **Current Account** (with AD Code enabled) | Bank | 1-2 weeks | ₹10-25k min bal | ⬜ | HDFC/ICICI/Axis/Kotak — ask for "AD Code ready" |
| 7 | **RCMC** (Registration Cum Membership Certificate) | Export Promotion Council | 2-4 weeks | ₹5-20k | ⬜ | Category-specific (see below) |

**Total Critical Path: 4-6 weeks, ~₹30-50k**

---

## Category-Specific Licenses (Apply When You Have Products)

| Product Category | License Required | Authority | Timeline | Cost |
|------------------|------------------|-----------|----------|------|
| **Food/Spices/Tea/Snacks** | FSSAI Central License | FSSAI | 30-60 days | ₹7,500/yr |
| **Ayurvedic/Herbal/Supplements** | AYUSH Manufacturing License + FSSAI | Min. of AYUSH | 60-90 days | ₹10-50k |
| **Handicrafts/Handloom** | EPCH Registration + RCMC | EPCH | 2-4 weeks | ₹5-10k |
| **Textiles/Apparel** | TEXPROCIL RCMC | TEXPROCIL | 2-3 weeks | ₹5k |
| **Organic Products** | NPOP Certification (India) / NOP (US) | APEDA / Accredited bodies | 3-6 months | ₹50k-2L |
| **Electronics** | BIS Certification (if selling in India) | BIS | 2-3 months | Varies |
| **Cosmetics** | CDSCO License + FSSAI (if ingestible) | CDSCO | 3-6 months | ₹25k+ |
| **Plant/Seeds/Agri** | Phytosanitary Certificate (per shipment) | PPQS | Per shipment | ₹500-2k |
| **Animal Products** | Veterinary Health Certificate | Animal Quarantine | Per shipment | ₹1-3k |

---

## Payment Gateway Requirements (Apply After Incorporation)

### Stripe (Global + India) — Primary for Buyer Payments
| Document | Required? |
|----------|-----------|
| Certificate of Incorporation | ✅ |
| MoA & AoA | ✅ |
| PAN Card (Company) | ✅ |
| GST Certificate | ✅ |
| IEC Certificate | ✅ |
| Board Resolution (authorizing signatory) | ✅ |
| Bank Account Proof (cancelled cheque + statement) | ✅ |
| Authorized Signatory PAN + Aadhaar | ✅ |
| Website URL (can be staging) | ✅ |
| **Timeline:** 1-2 weeks after all docs submitted |

### Razorpay / RazorpayX — For Vendor Payouts (INR)
| Document | Required? |
|----------|-----------|
| All above + TAN Certificate | ✅ |
| **Timeline:** 3-5 business days |

### PayPal Business — Optional Backup
| Document | Required? |
|----------|-----------|
| Similar to Stripe | ✅ |
| **Timeline:** 1-2 weeks |

---

## Shipping & Logistics Compliance

| Requirement | When Needed | Authority |
|-------------|-------------|-----------|
| **Shiprocket/ClickPost/NimbusPost Account** | After IEC + GST | Private aggregators |
| **Direct Carrier Accounts (DHL/FedEx/Aramex)** | Volume >500 shipments/mo | Carrier sales team |
| **Customs Broker (CHA)** | For high-value/complex shipments | CBIC licensed |
| **Dangerous Goods Declaration** | If shipping batteries, aerosols, etc. | IATA/DGCA |

---

## Tax Compliance Matrix

| Transaction Type | GST Treatment | TDS/TCS | Filing |
|------------------|---------------|---------|--------|
| **Export Sale (B2C)** | Zero-rated (0% GST, claim refund) | None | GSTR-1, GSTR-3B, RFD-01 |
| **Export Sale (B2B)** | Zero-rated (0% GST, claim refund) | None | GSTR-1, GSTR-3B, RFD-01 |
| **Domestic Sale (B2C)** | Applicable GST slab (5/12/18/28%) | TCS 1% (if marketplace) | GSTR-1, GSTR-3B |
| **Domestic Sale (B2B)** | Applicable GST slab | TDS 1% (buyer deducts) | GSTR-1, GSTR-3B |
| **Vendor Payout (Commission)** | GST on commission (18%) | TDS 10% (Section 194J) | 26Q, TDS Return |
| **Import (if any)** | IGST + Customs Duty | None | Bill of Entry, GSTR-3B |

---

## Data & Privacy Compliance

| Regulation | Applies? | Action Required |
|------------|----------|-----------------|
| **DPDP Act 2023 (India)** | ✅ Yes | Data consent, breach notification, DPO appointment |
| **GDPR (EU buyers)** | ✅ If selling to EU | Lawful basis, DPA with processors, EU representative |
| **CCPA (California buyers)** | ✅ If selling to CA | Opt-out, deletion rights, privacy policy |
| **PCI DSS** | ✅ If handling cards | Use Stripe Elements (SAQ A) — never store PAN |

---

## Intellectual Property

| Asset | Protection | Timeline |
|-------|------------|----------|
| Brand Name / Logo | Trademark (Class 35, 9, 42) | 6-12 months |
| Product Photography | Copyright (automatic) | Immediate |
| Unique Designs | Design Registration | 6-12 months |
| Proprietary Blends/Recipes | Trade Secret / Patent | Consult IP attorney |

---

## Weekly Action Tracker

| Week | Legal Milestone | Owner | Status |
|------|-----------------|-------|--------|
| 1 | Engage CA firm, submit director docs for incorporation | You | ⬜ |
| 2 | Incorporation certificate received; apply PAN/TAN/GST | CA | ⬜ |
| 3 | GST ARN received; apply IEC (online DGFT) | CA/You | ⬜ |
| 4 | IEC received; open current account + get AD Code | You/Bank | ⬜ |
| 5 | AD Code active; apply Stripe + Razorpay + Shiprocket | You | ⬜ |
| 6 | Payment gateways live; RCMC application (if needed) | You | ⬜ |
| 7 | **All critical path complete — Ready for production launch** | — | ⬜ |

---

## Documents to Keep Ready (Digital + Physical)

```
📁 Company
  ├── Certificate of Incorporation
  ├── MoA & AoA
  ├── PAN Card
  ├── TAN Certificate
  ├── GST Registration Certificate
  ├── IEC Certificate
  ├── Board Resolutions (banking, payment gateways, authorized signatory)
  └── Shareholding Pattern

📁 Banking
  ├── Current Account Opening Form
  ├── AD Code Letter from Bank
  ├── Cancelled Cheque
  ├── 3-month Bank Statement

📁 Compliance
  ├── RCMC (when obtained)
  ├── FSSAI / AYUSH / Category Licenses
  ├── Trademark Application Acknowledgment

📁 Operations
  ├── Vendor Agreement Template
  ├── Privacy Policy
  ├── Terms of Service
  ├── Refund/Return Policy
  ├── Shipping Policy
  └── Export Compliance SOP
```

---

## Budget Summary

| Category | Min Cost | Max Cost |
|----------|----------|----------|
| Incorporation + PAN/TAN | ₹15,000 | ₹25,000 |
| GST Registration | Free | Free |
| IEC | ₹500 | ₹500 |
| Bank Account + AD Code | ₹10,000 | ₹25,000 |
| RCMC (if applicable) | ₹5,000 | ₹20,000 |
| Category Licenses (per category) | ₹5,000 | ₹2,00,000 |
| CA Retainer (monthly) | ₹5,000 | ₹15,000 |
| **Total (Year 1, excl. category licenses)** | **~₹45,000** | **~₹85,000** |

---

## Red Flags — Do Not Proceed Without

1. ❌ **No IEC** → Cannot clear customs, cannot receive foreign currency legally
2. ❌ **No GST** → Cannot issue export invoices, cannot claim refunds
3. ❌ **No AD Code** → Bank will reject/hold foreign currency receipts
4. ❌ **No TAN** → Cannot deduct TDS on vendor payouts → penalties
5. ❌ **Composition GST Scheme** → Not allowed for exports/e-commerce

---

## Recommended CA Firms (Export-Experienced)

| Firm | Specialization | Contact |
|------|----------------|---------|
| **IndiaFilings** | Incorporation, IEC, GST, RCMC | indiafilings.com |
| **ClearTax** | GST, export refunds, compliance | cleartax.in |
| **Vakilsearch** | Legal, IP, compliance | vakilsearch.com |
| **Local CA with DGFT experience** | Ask: "How many IEC/RCMC done this year?" | Referral |

**Ask any CA:** "Show me 3 export clients you've set up end-to-end in last 6 months."