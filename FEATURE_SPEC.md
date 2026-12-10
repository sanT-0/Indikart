# Feature Specification: Domestic + International

> Single codebase, dual market logic. Region detected by **shipping address** + **currency**.

---

## 1. Buyer Storefront (Next.js)

### 1.1 Region Detection & Switching
| Feature | Global (Export) | India (Domestic) |
|---------|-----------------|------------------|
| **Default Currency** | USD (geo-IP) | INR |
| **Currency Switcher** | Header: 15+ currencies | Hidden (INR only) |
| **Language** | English, Hindi, Spanish, French, German, Arabic | English, Hindi, Regional (TA, TE, KA, ML, BN, GU, MR, PA) |
| **Price Display** | Tax-exclusive (duties at checkout) | Tax-inclusive (MRP) |
| **Shipping Calculator** | Duties + taxes + shipping shown before payment | Shipping only (free >₹999) |
| **Payment Methods** | Stripe: Cards, Apple Pay, Google Pay, SEPA, iDEAL, etc. | Razorpay: UPI, Cards, NetBanking, Wallets, COD |
| **Checkout Fields** | Full customs info (HS code, IEC, purpose code) | Standard + GSTIN (optional for B2B) |

### 1.2 Core Pages
| Page | Global Specifics | India Specifics |
|------|------------------|-----------------|
| **Home** | Hero: "Authentic Indian Products, Shipped Worldwide" | Hero: "Indian Products, Delivered in 1-3 Days" |
| **PLP** | Filter: "Ships to [Country]", "Duties Included" | Filter: "COD Available", "Delivers Tomorrow" |
| **PDP** | "Estimated Landed Cost: $XX (incl. duties)" | "Price inclusive of GST" + "COD Available" |
| **Cart** | Duties/taxes estimated per item | GST breakdown per item |
| **Checkout** | Customs declaration, purpose code, IEC (B2B) | GSTIN input, COD confirmation |
| **Order Confirmation** | Export docs links, tracking, duty payment info | Invoice (GST), tracking, COD amount |
| **Account** | Export order history, digital customs docs | GST invoice download, easy returns |

### 1.3 Internationalization (i18n)
| Locale | Currency | Language | RTL | Status |
|--------|----------|----------|-----|--------|
| en-US | USD | English | No | ✅ v1 |
| en-GB | GBP | English | No | ✅ v1 |
| en-IN | INR | English | No | ✅ v1 |
| hi-IN | INR | Hindi | No | ✅ v1 |
| ta-IN | INR | Tamil | No | ⏳ v1.1 |
| te-IN | INR | Telugu | No | ⏳ v1.1 |
| de-DE | EUR | German | No | ⏳ v1.2 |
| fr-FR | EUR | French | No | ⏳ v1.2 |
| es-ES | EUR | Spanish | No | ⏳ v1.2 |
| ar-AE | AED | Arabic | Yes | ⏳ v1.3 |

**Translation Management:** Crowdin (GitHub sync) → JSON → next-intl

---

## 2. Vendor / Supplier Portal

### 2.1 Onboarding Flow
```
Register → Email Verify → Business Details → KYC Upload → GSTIN Verify → Bank Add → Commission Agreement → Live
```
| Step | Fields | Validation |
|------|--------|------------|
| Business Details | Company name, type (Prop/Partnership/Pvt Ltd), address, PAN | PAN format, address autocomplete |
| KYC Upload | GST cert, PAN card, Cancelled cheque, Auth signatory ID proof | File type/size, OCR extraction |
| GSTIN Verify | Auto-fetch via GST API (GSP) | Valid, Active, Composition? (reject) |
| Bank Account | Account holder name, number, IFSC, type | Penny drop verification (RazorpayX) |
| Commission | Category-based default, negotiable | Min 12%, Max 30% |

### 2.2 Catalog Management
| Feature | Description |
|---------|-------------|
| **Product Creator** | Guided wizard: Category → Attributes → Variants → Images → Pricing → Compliance |
| **Bulk Import** | CSV/Excel template with validation (HS code, GST rate, weight mandatory) |
| **Inventory Sync** | Manual update + API webhook for ERP integration (future) |
| **Export Compliance Check** | Auto-validate: HS code exists, origin=IN, license if required |
| **Domestic Compliance** | Auto-validate: HSN code, GST rate, MRP printing |
| **Image Optimization** | Auto-resize, WebP, CDN upload (Cloudflare R2) |
| **Translation Assist** | Auto-translate title/description (Google Translate API) → vendor reviews |

### 2.3 Order Management
| View | Features |
|------|----------|
| **New Orders** | Filter: Export/Domestic, Print packing slip, Generate label |
| **Processing** | Mark shipped → auto-sends tracking to buyer |
| **Export Orders** | Download commercial invoice, packing list, COO |
| **Returns** | Approve/reject, initiate reverse pickup |
| **Payouts** | View schedule, download payout report, raise dispute |

### 2.4 Analytics Dashboard
| Metric | Visualization |
|--------|---------------|
| **Revenue** | Daily/Weekly/Monthly, Export vs Domestic split |
| **Orders** | Count, AOV, Conversion rate |
| **Top Products** | By revenue, units, margin |
| **Geography** | Heatmap: Countries (export) / States (domestic) |
| **Performance** | On-time ship rate, Return rate, Rating |
| **Payouts** | Pending, Processing, Completed, Failed |

---

## 3. Admin / Operations Dashboard

### 3.1 Order Operations
| Feature | Details |
|---------|---------|
| **Unified Order View** | Filter: Channel (Global/India), Status, Vendor, Date, Value |
| **Export Order Tools** | Generate shipping bill, track IEC/AD Code usage, duty refund status |
| **Domestic Order Tools** | GST invoice regen, e-way bill (if >₹50k), COD reconciliation |
| **Manual Intervention** | Hold/Release, Edit shipping, Add notes, Reassign vendor |
| **Bulk Actions** | Print labels, Export CSV, Update status, Send notifications |

### 3.2 Vendor Management
| Feature | Details |
|---------|---------|
| **Vendor List** | Status, KYC, Commission, Payout health, Performance score |
| **Onboarding Queue** | Review KYC, Approve/Reject with reasons |
| **Commission Rules** | Category defaults, Vendor overrides, Volume tiers |
| **Payout Management** | Schedule runs, Failed payouts retry, TDS certificates (Form 16A) |
| **Dispute Resolution** | Vendor vs Buyer, Vendor vs Platform |

### 3.3 Catalog & Content
| Feature | Details |
|---------|---------|
| **Product Approval** | New products → Review compliance, images, descriptions |
| **Category Management** | Tree structure, Attributes per category, HS code mapping |
| **HS Code Database** | Searchable, Auto-suggest, Country-specific duty rates |
| **Content CMS** | Pages, Banners, Blogs, SEO fields, Multi-language |

### 3.4 Financial & Compliance
| Report | Frequency | Recipients |
|--------|-----------|------------|
| **GSTR-1 Data** | Monthly | CA, Admin |
| **GSTR-3B Summary** | Monthly | CA, Admin |
| **Export Invoices Register** | Daily | CA, Compliance |
| **Shipping Bill Register** | Daily | Compliance, Logistics |
| **Vendor Payout Register** | Per run | Finance, Vendors |
| **TDS/TCS Summary** | Quarterly | CA |
| **Revenue Recognition** | Monthly | Finance, Founders |

---

## 4. Shipping & Logistics (Unified Engine)

### 4.1 Shipping Calculation Logic
```
INPUT: Cart (items with weight/dimensions) + Shipping Address + Channel (Global/India)
         ↓
DETERMINE: Vendor(s) for each item → Origin postcode(s)
         ↓
FOR EACH VENDOR GROUP:
  IF Channel == Global:
    CALL Shiprocket/ClickPost International API
    → Returns: Rate, ETD, Duties/Taxes (estimated), Carrier options
    → ADD: Platform markup (15%), Insurance (optional)
  IF Channel == India:
    CALL Shiprocket Domestic API
    → Returns: Rate, ETD, COD availability, Carrier options
    → ADD: Platform markup (10%), Free shipping threshold
         ↓
AGGREGATE: Show cheapest + fastest options per vendor group
         ↓
DISPLAY: "Standard (5-7 days) - $XX" | "Express (2-3 days) - $XX"
```

### 4.2 Label Generation & Manifest
| Trigger | Action |
|---------|--------|
| Order confirmed (payment captured) | Auto-create shipment in Shiprocket → Generate label + manifest |
| Vendor marks "Ready to Ship" | If vendor-managed: Vendor prints label from portal |
| Bulk orders | Admin → "Generate Manifest" → Download PDF for courier pickup |

### 4.3 Tracking & Notifications
| Event | Channel | Template |
|-------|---------|----------|
| Label Created | Email + SMS + WhatsApp | "Your order #1234 is being prepared" |
| Picked Up | Email + SMS | "Courier has collected your package" |
| In Transit | Email (daily digest) | "Your package is on the way" |
| Customs Clearance (Export) | Email + SMS | "Cleared customs, out for delivery" |
| Out for Delivery | SMS + WhatsApp | "Out for delivery today" |
| Delivered | Email + SMS + WhatsApp | "Delivered! Rate your experience" |
| Exception | SMS + Call (high value) | "Delivery issue - we're resolving" |

### 4.4 Return / Reverse Logistics
| Type | Global (Export) | India (Domestic) |
|------|-----------------|------------------|
| **Initiation** | Buyer requests → Admin approves → Return label (paid by buyer/platform) | Buyer requests → Auto-approve (policy) → Reverse pickup scheduled |
| **Shipping** | Buyer ships to India warehouse / vendor address | Courier picks up from buyer |
| **Refund** | After receipt + inspection (7-14 days) | After pickup scan (instant) or receipt (2-3 days) |
| **COD Refund** | N/A | Bank transfer / UPI (mandatory) |

---

## 5. Payments & Financial Flows

### 5.1 Buyer Payment Flow
```
Global Buyer (Stripe):
  Cart → Checkout → Stripe Payment Element → 3DS (if required) → Captured → Order Confirmed
  → Webhook: payment_intent.succeeded → Medusa: capture payment → Release for fulfillment

India Buyer (Razorpay):
  Cart → Checkout → Razorpay Checkout (UPI/Card/NetBanking/Wallet/COD)
  → If Prepaid: Captured → Order Confirmed
  → If COD: Order Confirmed (payment_pending) → Delivery → COD Collected → Razorpay settles
```

### 5.2 Vendor Payout Flow (RazorpayX)
```
Daily/Weekly/Monthly Cron:
  1. Calculate: For each vendor, sum (order_total - commission - shipping_charged_by_platform - fees)
  2. Deduct: TDS 10% (Section 194J) → Generate Form 16A
  3. Create: RazorpayX Payout linked to vendor contact
  4. Execute: Bulk payout via RazorpayX API
  5. Webhook: payout.processed → Update vendor ledger, send notification
  6. Failed: Retry (3x) → Alert admin → Vendor notified
```

### 5.3 Platform Revenue Recognition
| Stream | Recognition Timing |
|--------|-------------------|
| **Commission** | On order delivery (export: let export order; domestic: delivery scan) |
| **Shipping Markup** | On label generation |
| **Subscription Fees** | Monthly/Annual upfront |
| **Ad/Promotion Fees** | On campaign completion |

---

## 6. Export Compliance Automation

### 6.1 Document Generation (Per Export Order)
| Document | Trigger | Data Source | Format |
|----------|---------|-------------|--------|
| **Commercial Invoice** | Order confirmed | Order + Product HS codes + Vendor details | PDF (EasyPost template) |
| **Packing List** | Label generated | Shipment items + weights/dims | PDF |
| **Certificate of Origin** | If required by destination | Vendor IEC + Product origin | PDF (Chamber of Commerce template) |
| **Shipping Bill (SB)** | Courier pickup | Order + Customs data | JSON → Customs broker / ICEGATE |
| **e-Way Bill** | If domestic leg >₹50k | GSTIN + Invoice + Vehicle | NIC portal API |

### 6.2 HS Code Management
| Feature | Implementation |
|---------|----------------|
| **Master Database** | 8-digit HSN codes with descriptions, GST rates, export restrictions |
| **Auto-Suggest** | On product create: ML model (TF.js) suggests HS code from title/category |
| **Validation** | Cross-check with DGFT restricted items list |
| **Country-Specific** | Store duty rates per HS code per destination country (update quarterly) |

### 6.3 GST Export Refund (RFD-01)
| Step | Automation |
|------|------------|
| **Eligibility** | Tag orders: is_export + payment_received_in_foreign_currency + shipping_bill_filed |
| **Data Prep** | Monthly: Aggregate invoices, shipping bills, BRC/FIRC receipts |
| **Filing** | Export to CA template (JSON → Excel) → CA files RFD-01 |
| **Tracking** | Dashboard: Refund claimed, acknowledged, sanctioned, credited |

---

## 7. SEO & Content Strategy

### 7.1 Technical SEO (Next.js)
| Feature | Implementation |
|---------|----------------|
| **SSR/ISR** | Product pages: ISR (revalidate 1hr); Category: ISR (6hr); Static: Home, About |
| **Sitemap** | Auto-generated: Products, Categories, Vendors, Blog, Static pages |
| **Robots.txt** | Dynamic: Disallow admin, vendor portal, checkout, account |
| **Schema.org** | Product, Offer, AggregateRating, Breadcrumb, Organization, WebSite |
| **Hreflang** | Per page: `<link rel="alternate" hreflang="en-US" href="...">` |
| **Core Web Vitals** | Next/Image, Font optimization, Script loading strategy |

### 7.2 Content Architecture
| Content Type | Purpose | Target Keywords |
|--------------|---------|-----------------|
| **Product Pages** | Conversion | "buy [product] online", "[product] export from India" |
| **Category Pages** | Browse + SEO | "[category] wholesale India", "Indian [category] suppliers" |
| **Vendor Pages** | Trust + Long-tail | "[vendor name] products", "artisan [craft] India" |
| **Blog/Guides** | Top-of-funnel | "how to import from India", "Indian spices health benefits" |
| **Country Guides** | Export education | "import duties India to USA", "shipping from India to UAE" |
| **Festival/Seasonal** | Timely traffic | "Diwali gifts international shipping", "Wedding favors bulk India" |

### 7.3 Marketplace SEO (Vendor Products)
| Strategy | Implementation |
|----------|----------------|
| **Unique Content** | Vendor provides 200+ word description; platform adds specs, reviews, FAQ |
| **Canonical URLs** | Single product URL per variant (no duplicate vendor pages) |
| **Vendor Subdomain?** | No — keep authority on main domain; vendor profile pages only |
| **Review Schema** | AggregateRating from verified buyers only |

---

## 8. Feature Prioritization (MoSCoW)

### Must Have (v1 Launch)
- [ ] Multi-currency storefront (USD, INR, EUR, GBP, AED)
- [ ] Hindi + English i18n
- [ ] Vendor onboarding + KYC + payouts
- [ ] Product catalog with HS code + GST compliance
- [ ] Unified checkout (Stripe global + Razorpay India + COD)
- [ ] Shiprocket integration (rates, labels, tracking)
- [ ] Commercial invoice + packing list generation
- [ ] GST-compliant invoices (domestic + export zero-rated)
- [ ] Admin dashboard (orders, vendors, payouts, basic reports)
- [ ] PWA (installable, offline cart)

### Should Have (v1.1 - Month 3)
- [ ] Regional Indian languages (TA, TE, KA, ML, BN, GU, MR, PA)
- [ ] ClickPost as backup shipping provider
- [ ] Certificate of Origin generation
- [ ] Vendor bulk import (CSV)
- [ ] Advanced search (Meilisearch: facets, synonyms, typo-tolerance)
- [ ] Automated GST return data export (GSTR-1, GSTR-3B)
- [ ] Return/refund workflow (buyer + vendor)
- [ ] Email/SMS/WhatsApp notifications (template engine)

### Could Have (v1.2 - Month 5)
- [ ] EU/US/ME specific payment methods (Klarna, Afterpay, Tamara)
- [ ] AI product description generator for vendors
- [ ] Dynamic duty/tax calculator per destination (landed cost guarantee)
- [ ] Vendor performance gamification (badges, tiers)
- [ ] Affiliate/referral program
- [ ] Gift cards (multi-currency)
- [ ] Subscription/repeat orders

### Won't Have (v1.x)
- [ ] Mobile native apps
- [ ] B2B wholesale portal (net terms, bulk pricing)
- [ ] Multi-warehouse inventory allocation
- [ ] AI recommendations
- [ ] Loyalty points
- [ ] Live chat support

---

## 9. Edge Cases & Error Handling

| Scenario | Handling |
|----------|----------|
| **Vendor KYC rejected** | Notify with specific reasons; 30-day re-upload window |
| **Payment captured but vendor OOS** | Auto-refund + notify buyer; penalize vendor (commission clawback) |
| **Customs holds shipment** | Alert buyer + vendor; provide docs; 30-day max hold → return/refund |
| **FX rate API down** | Use cached rate (max 24h old); alert admin; fallback to RBI reference rate |
| **Shiprocket API down** | Failover to ClickPost; if both down → manual label + alert |
| **COD buyer refuses delivery** | Return to vendor; vendor bears return shipping; platform waives commission |
| **Export payment not received in 90 days** | Flag for RBI compliance; restrict vendor from new export orders |
| **GSTIN becomes inactive** | Auto-suspend vendor; notify; reactivate on renewal proof |