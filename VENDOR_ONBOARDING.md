# Vendor / Supplier Onboarding Specification

> **Goal:** Get Indian artisans, manufacturers, and brands selling globally + domestically in < 7 days from registration to first live product.

---

## Vendor Types & Requirements

| Vendor Type | Description | Commission | Fulfillment | Export Ready? |
|-------------|-------------|------------|-------------|---------------|
| **Artisan/Producer** | Makes products themselves (weavers, potters, farmers) | 15-20% | Self-ship (platform label) | Needs guidance |
| **Manufacturer** | Factory/unit, multiple SKUs, B2B experienced | 12-18% | Self-ship or platform warehousing | Usually ready |
| **Brand/Aggregator** | Curates from multiple artisans, owns brand | 18-25% | Self-ship | Often ready |
| **Dropship Partner** | Holds inventory, ships on your order | 20-30% | Platform label | Needs IEC |
| **Marketplace Seller** | Independent, manages own catalog/pricing | 20-25% | Self-ship | Varies |

---

## Onboarding Flow (7 Steps)

```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│  1. REGISTER│──▶│  2. VERIFY  │──▶│  3. BUSINESS│──▶│  4. KYC     │
│  (Email,    │   │  EMAIL      │   │  DETAILS    │   │  UPLOAD     │
│   Password) │   │  (OTP)      │   │  (PAN, GST) │   │  (4 Docs)   │
└─────────────┘   └─────────────┘   └─────────────┘   └──────┬──────┘
                                                              │
┌─────────────┐   ┌─────────────┐   ┌─────────────┐          │
│  7. LIVE    │◀──│  6. PAYOUT  │◀──│  5. COMPLIANCE│◀─────────┘
│  (Products  │   │  SETUP      │   │  CHECK      │
│   Approved) │   │  (Bank,     │   │  (GSTIN,    │
│             │   │   RazorpayX)│   │   IEC)      │
└─────────────┘   └─────────────┘   └─────────────┘
```

---

## Step-by-Step Specification

### Step 1: Register (Public)
| Field | Type | Validation |
|-------|------|------------|
| Email | Email | Unique, OTP verified |
| Password | Password | Min 8 chars, 1 upper, 1 number, 1 special |
| Phone | Tel (India) | +91 XXXXX XXXXX, OTP verified |
| Referral Code | Text | Optional, tracks referrer |

**Output:** `User` created (unverified), `VendorApplication` created (status: `started`)

---

### Step 2: Verify Email + Phone
| Action | Method |
|--------|--------|
| Email OTP | 6-digit, expires 10 min, max 3 attempts |
| Phone OTP | 6-digit, expires 5 min, max 3 attempts |
| Resend | Cooldown 60s |

**Output:** `User.verified = true`, `VendorApplication.status = 'business_details'`

---

### Step 3: Business Details
| Field | Type | Validation | Source |
|-------|------|------------|--------|
| **Entity Type** | Select | Proprietorship / Partnership / LLP / Pvt Ltd / Public Ltd / Trust | — |
| **Legal Name** | Text | Required, matches PAN | — |
| **Trade Name** | Text | Required (brand name) | — |
| **PAN** | Text | Regex: `[A-Z]{5}[0-9]{4}[A-Z]` | Auto-fetch name from PAN API |
| **GSTIN** | Text | Regex: `[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}` | **Validate via GSP API** |
| **IEC** | Text | Optional (10-digit alphanumeric) | Validate via DGFT API if provided |
| **Registered Address** | Address | Required, PIN code autocomplete | — |
| **Business Category** | Multi-select | Handicrafts, Textiles, Food, Ayurveda, etc. | Determines RCMC need |

**GSP API Response Stored:**
```json
{
  "gstin": "29ABCDE1234F1Z5",
  "legal_name": "EXAMPLE PRIVATE LIMITED",
  "trade_name": "Example Brand",
  "status": "ACTIVE",
  "taxpayer_type": "Regular",
  "constitution": "Private Limited Company",
  "address": { ... },
  "composition_scheme": false
}
```
**Reject if:** `composition_scheme = true` OR `status != 'ACTIVE'`

**Output:** `VendorApplication.status = 'kyc_upload'`

---

### Step 4: KYC Document Upload (4 Documents)

| # | Document | Required For | Validation |
|---|----------|--------------|------------|
| 1 | **GST Registration Certificate** | All | PDF/JPG/PNG, < 5MB, OCR extracts GSTIN |
| 2 | **PAN Card** (Entity) | All | PDF/JPG/PNG, < 5MB, matches Step 3 PAN |
| 3 | **Cancelled Cheque / Bank Statement** | All | PDF/JPG/PNG, < 5MB, shows account holder name + IFSC |
| 4 | **Authorized Signatory ID** (Aadhaar/Passport) | All | PDF/JPG/PNG, < 5MB, face match optional |

**Upload Flow:**
1. Presigned URL (S3/R2) generated per document
2. Client uploads directly to storage
3. Webhook → Virus scan → OCR (Textract) → Metadata stored
4. Admin sees "Review KYC" queue with extracted data side-by-side

**Output:** `VendorApplication.status = 'compliance_check'`

---

### Step 5: Compliance Check (Automated + Manual)

| Check | Automated? | Action on Fail |
|-------|------------|----------------|
| GSTIN valid & active | ✅ | Auto-reject with reason |
| Not composition scheme | ✅ | Auto-reject |
| PAN matches GSTIN legal name | ✅ | Flag for manual review |
| IEC valid (if provided) | ✅ | Warning only |
| GST cert matches GSTIN | ⚠️ OCR | Manual verify |
| Bank account name matches entity | ⚠️ OCR | Manual verify |
| Category requires RCMC? | ✅ | If yes → require RCMC upload |
| Category requires FSSAI/AYUSH? | ✅ | If yes → require license upload |

**Admin Review Queue:**
- Side-by-side: Uploaded doc vs Extracted data vs Government API data
- Actions: **Approve** / **Reject with reason** / **Request re-upload**
- SLA: 24 hours

**Output:** `VendorApplication.status = 'payout_setup'` (if approved) OR `rejected`

---

### Step 6: Payout Setup

| Field | Type | Validation |
|-------|------|------------|
| **Bank Account Holder Name** | Text | Must match entity/proprietor name |
| **Account Number** | Text | 9-18 digits |
| **IFSC** | Text | 11 chars, valid bank |
| **Account Type** | Select | Current / Savings |
| **Beneficiary Email** | Email | For RazorpayX contact |

**Penny Drop Verification (RazorpayX):**
```
POST /fund_accounts/validate
→ Deposits ₹1 → Returns beneficiary name
→ Match with provided name (≥80% fuzzy match)
→ Success: fund_account created, contact created
```

**Commission Agreement (Digital):**
- Shows: Category default %, Vendor negotiated %, TDS 10% disclosure
- Checkbox: "I agree to terms" + IP + Timestamp stored
- PDF generated and emailed

**Output:** `Vendor` record created, `status = 'active'`, `VendorApplication.status = 'completed'`

---

### Step 7: Go Live
- Vendor can now: Create products, Receive orders, Get payouts
- Welcome email: Portal link, Catalog guide, Compliance checklist, Support contacts
- First product review: Admin approves first 3 products (then auto-approve)

---

## Vendor Dashboard Features

### Dashboard Home
| Widget | Data Source |
|--------|-------------|
| **Revenue (MTD)** | Sum of `vendor_payout_amount` for delivered orders |
| **Orders to Ship** | Count of `confirmed` orders assigned to vendor |
| **Pending Payout** | Sum of approved but unpaid vendor payouts |
| **Performance Score** | `(On-time ship rate * 0.4) + (Rating * 0.3) + (Return rate inverse * 0.3)` |
| **Compliance Status** | Green/Yellow/Red (GST, IEC, License expiry alerts) |

### Product Management
| Feature | Spec |
|---------|------|
| **Create Product** | 7-step wizard (Category → Basics → Attributes → Variants → Images → Pricing → Compliance) |
| **Bulk Import** | CSV template (50 columns), Validation report, Preview before commit |
| **Export Compliance Check** | Auto-validates: HS code, Origin=IN, License if restricted, Weight/Dims for shipping |
| **Domestic Compliance** | Auto-validates: HSN code, GST rate, MRP |
| **Image Manager** | Drag-drop, Auto-resize (1200x1200, 800x800, 400x400), WebP, Alt text |
| **Translation Assist** | "Translate to Hindi/English" button (Google Translate API) |
| **Inventory Sync** | Manual input + Webhook endpoint for ERP (future) |
| **Product Status** | Draft → Submitted → Approved / Rejected → Live / Unlisted |

### Order Management
| View | Filters | Actions |
|------|---------|---------|
| **New Orders** | Export/Domestic, Date, Value | Print Packing Slip, Generate Label, Mark Ready |
| **Processing** | Carrier, Status | Update Tracking, Print Manifest |
| **Shipped** | Date Range | View Tracking, Download Docs |
| **Returns** | Status | Approve/Reject, Schedule Pickup |
| **Cancelled** | Reason | View Details |

**Export Order Detail Shows:**
- Commercial Invoice (Download)
- Packing List (Download)
- Certificate of Origin (Download if applicable)
- Shipping Bill Number (When filed)
- Let Export Order Date

### Payouts
| Tab | Content |
|-----|---------|
| **Upcoming** | Calculated amount, Period, Scheduled date |
| **History** | All payouts with status, UTR, Date, TDS deducted |
| **Statements** | Monthly PDF (Revenue, Commission, TDS, Net) |
| **Tax Docs** | Form 16A (Quarterly), TDS Certificate |
| **Disputes** | Raise ticket for missing/incorrect payout |

---

## Commission Structure

| Category | Default Commission | Negotiable Range | Notes |
|----------|-------------------|------------------|-------|
| Handicrafts / Handloom | 15% | 12-20% | Lower for GI-tagged |
| Textiles / Apparel | 18% | 15-22% | |
| Food / Spices / Tea | 20% | 18-25% | Higher for perishables |
| Ayurveda / Herbal | 20% | 18-25% | |
| Home Decor | 18% | 15-22% | |
| Jewelry / Accessories | 22% | 20-28% | High value, high risk |
| Electronics | 12% | 10-15% | Low margin |
| **Volume Tiers** (Quarterly GMV) | | | |
| ₹0 - 10L | Base % | — | |
| ₹10L - 50L | -1% | — | |
| ₹50L - 1Cr | -2% | — | |
| ₹1Cr+ | -3% | Custom | |

**Commission Calculation:**
```
vendor_payout = order_item_total
  - (order_item_total * commission_rate)
  - shipping_charged_by_platform (if platform manages shipping)
  - payment_gateway_fee (pro-rated)
  - TDS (10% on commission + fees)
```

---

## Payout Schedule & Mechanics

| Schedule | Cut-off | Payout Day | Min Amount |
|----------|---------|------------|------------|
| **Weekly** | Sunday 23:59 | Wednesday | ₹1,000 |
| **Bi-weekly** | 15th & Month-end | +3 business days | ₹1,000 |
| **Monthly** | Month-end 23:59 | 5th of next month | ₹500 |

**Payout Run (Automated Cron):**
```python
# Runs at 6 AM on payout day
for vendor in active_vendors:
    if vendor.payout_schedule == today_schedule:
        amount = calculate_pending_payout(vendor)
        if amount >= vendor.min_payout_amount:
            create_razorpayx_payout(vendor, amount)
        else:
            carry_forward(vendor)
```

**TDS Handling:**
- Deduct 10% on **commission + platform fees** (Section 194J)
- Generate Form 16A quarterly (July, Oct, Jan, Apr)
- Vendor downloads from dashboard

**Failed Payout Flow:**
1. RazorpayX webhook: `payout.failed`
2. Retry 1: +2 hours
3. Retry 2: +24 hours
4. Retry 3: +72 hours
5. After 3 failures: Alert admin + vendor, hold funds
6. Admin resolves (update bank details) → Manual retry

---

## Vendor Agreement (Key Clauses)

| Clause | Summary |
|--------|---------|
| **Exclusivity** | Non-exclusive (vendor can sell elsewhere) |
| **Commission** | As per schedule, 30-day notice for changes |
| **Pricing** | Vendor sets MRP; Platform sets export markup (configurable) |
| **Quality** | Vendor warrants authenticity, compliance with laws |
| **Shipping** | Vendor ships within 24h (48h for export); Platform provides label |
| **Returns** | Vendor accepts returns per policy; Platform mediates disputes |
| **IP Rights** | Vendor grants license to use images/descriptions for marketing |
| **Termination** | 30-day notice; Immediate for fraud/compliance breach |
| **Data** | Vendor data deleted 90 days post-termination (GST records retained 7yrs) |
| **Governing Law** | India, Bangalore jurisdiction |

---

## Vendor Acquisition Strategy

### Target Categories (Priority Order)
| Priority | Category | Target Vendors (Year 1) | Sourcing Channel |
|----------|----------|------------------------|------------------|
| 1 | Handicrafts / Home Decor | 50 | EPCH fairs, Craft clusters, Dastkar, state emporiums |
| 2 | Textiles / Apparel | 40 | TEXPROCIL, Clusters (Tirupur, Surat, Bhuj), Instagram |
| 3 | Food / Spices / Tea | 30 | Spices Board, APEDA, Organic fairs, Direct farmer groups |
| 4 | Ayurveda / Herbal | 20 | AYUSH clusters, Kerala/UTTARAKHAND manufacturers |
| 5 | Jewelry / Accessories | 15 | GJEPC, Jaipur/Kolkata clusters |
| **Total** | | **155** | |

### Onboarding Funnel Targets
| Stage | Target Conversion | Volume (Month 6) |
|-------|-------------------|------------------|
| Outreach → Registration | 20% | 500 contacted |
| Registration → KYC Submitted | 60% | 100 registered |
| KYC Submitted → Approved | 70% | 60 KYC submitted |
| Approved → First Product Live | 80% | 42 approved |
| First Product → First Sale | 60% | 25 active vendors |

### Outreach Script (WhatsApp/Email)
> **Subject:** Sell your [Category] globally — Zero export hassle
>
> Hi [Name],
>
> We're BharatBazaar — a new platform helping Indian makers like you sell worldwide **without handling export paperwork**.
>
> **What we handle:** Customs docs, international shipping, duties/taxes, foreign payments, vendor payouts in INR.
>
> **What you do:** Make great products, pack them, hand to courier.
>
> **Commission:** 15-20% (vs 30-40% on marketplaces)
> **Payouts:** Weekly to your bank account
> **Support:** Dedicated account manager
>
> We're onboarding 50 founding vendors this quarter. Interested in a 15-min call?
>
> [Calendly Link]
>
> Thanks,
> [Your Name]
> Founder, BharatBazaar

---

## Vendor Support SLA

| Channel | Response Time | Hours |
|---------|---------------|-------|
| **WhatsApp Business** | 2 hours | 9 AM - 7 PM IST |
| **Email** | 4 hours | 9 AM - 7 PM IST |
| **Phone (Escalation)** | 30 min | 9 AM - 7 PM IST |
| **Portal Ticket** | 24 hours | 24/7 |

**Dedicated Support for Top 20 Vendors (by GMV):**
- Named Account Manager
- Monthly Business Review
- Priority feature requests
- Custom commission terms

---

## Compliance Calendar (Vendor-Facing)

| Month | Action | Owner |
|-------|--------|-------|
| **Monthly** | GST Return (GSTR-1/3B) data shared | Platform → Vendor |
| **Quarterly** | Form 16A (TDS Certificate) issued | Platform → Vendor |
| **Quarterly** | RCMC Renewal Check (if applicable) | Platform alerts Vendor |
| **Annually** | FSSAI / AYUSH License Renewal Check | Platform alerts Vendor |
| **Annually** | IEC Modification (if address/bank change) | Vendor informs Platform |
| **Per Shipment** | Commercial Invoice + Packing List auto-generated | Platform |
| **Per Export Order** | Shipping Bill filing (via courier/CHA) | Platform/Courier |

---

## Vendor Performance Metrics (Internal)

| Metric | Target | Action if Below |
|--------|--------|-----------------|
| **On-Time Ship Rate** | > 95% | Warning → Probation → Suspend |
| **Order Accuracy** | > 98% | Root cause analysis |
| **Return Rate** | < 8% | Quality audit |
| **Customer Rating** | > 4.2/5 | Coaching |
| **Response Time (Buyer Msg)** | < 4 hours | Auto-escalate |
| **Compliance Score** | 100% | Auto-suspend on expiry |
| **Payout Success** | 100% | Immediate fix |

---

## Vendor Exit / Offboarding

| Trigger | Process |
|---------|---------|
| **Vendor Request** | 30-day notice → Complete pending orders → Final payout → Data export |
| **Platform Termination (Breach)** | Immediate suspension → 7-day appeal → Final payout (minus disputes) |
| **Inactivity (90 days no orders)** | Notice → 30-day grace → Archive (data retained) |
| **Compliance Expiry (No renewal)** | 30-day warning → Suspend → 60-day → Terminate |

**Data Retention:** GST records 7 years, Payout records 7 years, KYC docs 3 years post-exit.