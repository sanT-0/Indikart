# Customs & Export Compliance Automation

> **Goal:** Zero-manual-effort customs documentation for every export order. Vendor ships; platform handles paperwork.

---

## Compliance Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         EXPORT ORDER PLACED                                 │
│  (Payment captured, is_export=true, shipping_address.country != IN)        │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    COMPLIANCE ENGINE (Medusa Module)                        │
│  1. VALIDATE: HS codes, Origin=IN, Restrictions, Licenses                  │
│  2. CALCULATE: Duties/taxes per destination (landed cost)                  │
│  3. GENERATE: Commercial Invoice, Packing List, COO (if needed)            │
│  4. TRANSMIT: To Courier/CHA for Shipping Bill Filing (ICEGATE)            │
│  5. TRACK: Shipping Bill → Let Export Order → BRC/FIRC                     │
│  6. REPORT: GST Refund (RFD-01) Data, Monthly Export Register              │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
           ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
           │   COURIER     │ │    CHA /      │ │   VENDOR      │
           │  (Shiprocket/ │ │  Customs      │ │  (Receives    │
           │   ClickPost)  │ │  Broker       │ │  Copies)      │
           │               │ │               │ │               │
           │ • Shipping    │ │ • Shipping    │ │ • Commercial  │
           │   Bill Filing │ │   Bill Filing │ │   Invoice     │
           │ • Label +     │ │ • Classification│ │ • Packing     │
           │   Customs     │ │ • Duty Payment│ │   List        │
           │   Docs        │ │ • Advisory    │ │ • COO         │
           └───────────────┘ └───────────────┘ └───────────────┘
```

---

## 1. Product-Level Compliance (Pre-requisite)

### HS Code Master Data
```sql
-- 8-digit HSN with compliance metadata
CREATE TABLE hs_codes (
  code VARCHAR(8) PRIMARY KEY,           -- '62142010'
  description TEXT NOT NULL,             -- 'Cotton scarves, handloom'
  gst_rate DECIMAL(5,2) NOT NULL,        -- 5.00 (5%)
  is_exportable BOOLEAN DEFAULT true,
  is_restricted BOOLEAN DEFAULT false,   -- DGFT restricted
  restriction_type VARCHAR(50),          -- 'PROHIBITED' | 'LICENSE_REQUIRED' | 'QUOTA'
  license_authority VARCHAR(100),        -- 'DGFT', 'FSSAI', 'AYUSH', 'PPQS'
  license_form VARCHAR(50),              -- 'FORM_A', 'PHYTO_CERT', 'VET_CERT'
  quota_country_codes TEXT[],            -- ['CN', 'US'] if quota applies
  unit_of_measure VARCHAR(10) DEFAULT 'PCS', -- PCS, KG, MTR, LTR
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Product Compliance Fields (Extended)
```typescript
interface ProductExportCompliance {
  hs_code: string                         // Validated against hs_codes table
  origin_country: 'IN'                    // Hardcoded for now
  manufacturer?: string                   // For COO
  
  // License Requirements
  requires_export_license: boolean
  license_type?: 'FSSAI' | 'AYUSH' | 'PHYTO' | 'VET' | 'BIS' | 'WILDLIFE' | 'CITES'
  license_number?: string
  license_expiry?: Date
  
  // Restrictions
  restricted_countries?: string[]         // ISO2 codes where prohibited
  restricted_message?: string             // "Prohibited in EU per Regulation XYZ"
  
  // Valuation
  fob_value_usd?: number                  // For customs if different from sale price
  export_incentive_eligible: boolean      // RoDTEP, MEIS, RoSCTL
  incentive_rate_percent?: number         // e.g., 2% RoDTEP
  
  // Packaging
  packaging_type: 'BOX' | 'BAG' | 'DRUM' | 'CRATE' | 'PALLET'
  net_weight_kg: number
  gross_weight_kg: number
  dimensions_cm: { l: number; w: number; h: number }
}
```

### Validation on Product Create/Update
```typescript
async function validateExportCompliance(product: Product) {
  const hs = await getHSCode(product.hs_code)
  
  // 1. HS Code exists
  if (!hs) throw new Error(`Invalid HS Code: ${product.hs_code}`)
  
  // 2. Not prohibited for export
  if (hs.restriction_type === 'PROHIBITED') {
    throw new Error(`Export prohibited: ${hs.description}`)
  }
  
  // 3. License check
  if (hs.restriction_type === 'LICENSE_REQUIRED') {
    if (!product.export_compliance.license_number) {
      throw new Error(`License required: ${hs.license_authority} (${hs.license_form})`)
    }
    // Verify license validity via API (if available)
    await verifyLicense(product.export_compliance.license_type, product.export_compliance.license_number)
  }
  
  // 4. Weight/Dims mandatory for shipping
  if (!product.export_compliance.net_weight_kg || !product.export_compliance.gross_weight_kg) {
    throw new Error('Net and Gross weight required for export')
  }
  
  return { valid: true, warnings: [] }
}
```

---

## 2. Order-Level Compliance (Per Export Order)

### Export Order Data Assembly
```typescript
interface ExportOrderData {
  // Order Basics
  order_id: string
  order_number: string                    // EXP-20261210-00123
  order_date: Date
  currency: string                        // USD, EUR, GBP, etc.
  exchange_rate: number                   // RBI rate on order date
  incoterm: 'DDP' | 'DAP' | 'CIF'        // Platform: DDP
  
  // Exporter (Platform/Vendor)
  exporter: {
    iec: string                           // Platform IEC (or Vendor IEC if direct)
    gstin: string                         // Platform GSTIN
    pan: string
    name: string
    address: Address
    phone: string
    email: string
    ad_code: string                       // Bank AD Code
  }
  
  // Importer (Buyer)
  importer: {
    name: string
    address: Address
    phone: string
    email: string
    tax_id?: string                       // EORI (EU), EIN (US), TRN (UAE), etc.
    import_license?: string               // If required by destination
  }
  
  // Items (Per Vendor Group)
  items: ExportOrderItem[]
  
  // Shipping
  shipment: {
    mode: 'AIR' | 'SEA' | 'COURIER'
    carrier: string
    service_level: string
    awb_number?: string
    port_of_loading: string               // e.g., 'INBOM1' (Mumbai Air)
    port_of_discharge: string             // e.g., 'USLAX' (LAX)
    vessel_flight?: string
    sailing_date?: Date
  }
  
  // Compliance
  compliance: {
    shipping_bill_type: 'FREE' | 'DUTIABLE' | 'DRAWBACK'
    export_scheme?: 'RODTEP' | 'MEIS' | 'ROSCTL' | 'NONE'
    ecommerce_export: boolean             // True for B2C ≤ $25k
    purpose_code: string                  // RBI Purpose Code (P0101, P0102, etc.)
  }
}

interface ExportOrderItem {
  line_id: string
  vendor_id: string
  product_id: string
  variant_id: string
  sku: string
  description: string
  hs_code: string                         // 8-digit
  quantity: number
  unit: string                            // PCS, KG, MTR
  unit_price: number                      // In order currency
  total_price: number                     // In order currency
  total_price_inr: number                 // Converted at exchange_rate
  origin_country: 'IN'
  net_weight_kg: number
  gross_weight_kg: number
  fob_value_usd: number                   // For customs valuation
  export_incentive?: {
    scheme: string
    rate_percent: number
    amount_inr: number
  }
}
```

---

## 3. Document Generation

### Commercial Invoice (Primary Customs Document)
**Template:** EasyPost / Custom PDF (compliant with WCO/ICC standards)

```typescript
// Generated at: Label Creation (Shipment Created)
// Format: PDF (A4) + JSON (for API transmission)
interface CommercialInvoiceData {
  // Header
  invoice_number: string                  // CI-EXP-20261210-00123
  invoice_date: Date
  order_number: string
  
  // Parties
  exporter: ExporterDetails
  importer: ImporterDetails
  
  // Terms
  incoterm: string                        // DDP
  payment_terms: 'PREPAID'                // Platform collects
  currency: string
  exchange_rate: number
  exchange_rate_date: Date
  exchange_rate_source: 'RBI'
  
  // Items (Per Vendor Group = Separate Invoice)
  items: InvoiceItem[]
  
  // Totals
  subtotal: number
  freight_charges: number                 // International shipping
  insurance_charges: number               // If applicable
  other_charges: number                   // Platform fee, etc.
  total_invoice_value: number
  total_invoice_value_inr: number
  
  // Declaration
  declaration_text: string                // Standard customs declaration
  authorized_signatory: SignatoryDetails
  
  // Barcodes/QR
  qr_code: string                         // Encodes invoice data for customs scan
  barcode: string                         // Invoice number Code128
}

interface InvoiceItem {
  line_number: number
  description: string
  hs_code: string
  quantity: number
  unit: string
  unit_price: number                      // In invoice currency
  total_price: number                     // In invoice currency
  origin_country: 'IN'
  net_weight_kg: number
  gross_weight_kg: number
  fob_value_usd: number
}
```

### Packing List
```typescript
interface PackingListData {
  packing_list_number: string             // PL-EXP-20261210-00123
  invoice_number: string                  // Linked CI
  order_number: string
  date: Date
  
  // Shipment
  awb_number: string
  carrier: string
  packages: PackageDetail[]
  
  // Totals
  total_packages: number
  total_gross_weight_kg: number
  total_net_weight_kg: number
  total_volume_cbm: number
  
  // Declaration
  declaration: "We certify the above particulars are true and correct..."
  signatory: SignatoryDetails
}

interface PackageDetail {
  package_number: number
  package_type: 'BOX' | 'CARTON' | 'BAG' | 'CRATE' | 'PALLET'
  contents: PackageContent[]
  gross_weight_kg: number
  net_weight_kg: number
  dimensions_cm: { l: number; w: number; h: number }
  volume_cbm: number
  marks_numbers: string                   // "MADE IN INDIA", "FRAGILE", etc.
}

interface PackageContent {
  product_name: string
  sku: string
  hs_code: string
  quantity: number
  net_weight_kg: number
}
```

### Certificate of Origin (COO)
**When Required:** Preferential trade agreements (India-UAE CEPA, India-Australia ECTA, GSP)
**Template:** Chamber of Commerce format (Digital COO via DGFT e-CoO platform)

```typescript
interface CertificateOfOriginData {
  certificate_number: string              // COO-EXP-20261210-00123
  invoice_number: string
  order_number: string
  date: Date
  
  exporter: ExporterDetails
  importer: ImporterDetails
  
  // Origin Criteria
  origin_criterion: 'WO' | 'PE' | 'RVC' | 'CTC'  // Wholly Obtained, Product Specific, RVC, CTC
  preferential_treatment: string          // 'India-UAE CEPA', 'GSP', 'MFN'
  
  items: COOItem[]
  
  // Authorization
  issuing_authority: 'CHAMBER_OF_COMMERCE' | 'DGFT_ECOO'
  authorized_signatory: SignatoryDetails
  chamber_stamp?: string                  // Digital stamp
  
  // Verification
  verification_url: string                // https://ecoo.dgft.gov.in/verify/XXX
  qr_code: string
}

interface COOItem {
  line_number: number
  description: string
  hs_code: string
  quantity: number
  unit: string
  origin_criterion: string
  value_usd: number
}
```

---

## 4. Shipping Bill Filing (ICEGATE)

### Flow: Platform → Courier/CHA → Customs
```
Platform Generates Shipping Bill Data (JSON)
         │
         ▼
Courier/CHA Receives via API / SFTP
         │
         ▼
CHA Files on ICEGATE (Indian Customs Gateway)
         │
         ▼
Customs Processing → Assessment → Examination (if any) → Let Export Order (LEO)
         │
         ▼
Shipping Bill Number Generated (SBN-XXXXXXXXXX)
         │
         ▼
Platform Receives SB Number + LEO Date (Webhook / CHA Portal)
         │
         ▼
Update Order.export_details.shipping_bill_number, let_export_order_date
```

### Shipping Bill Data (SB-I / SB-II / SB-III)
```typescript
interface ShippingBillData {
  // Exporter
  iec: string
  gstin: string
  ad_code: string
  exporter_name: string
  exporter_address: Address
  
  // Importer
  importer_name: string
  importer_address: Address
  importer_country: string
  importer_tax_id?: string
  
  // Shipment
  sb_type: 'FREE' | 'DUTIABLE' | 'DRAWBACK' | 'RE-EXPORT'
  port_of_loading: string                 // Customs location code (e.g., INBOM1)
  port_of_discharge: string
  mode_of_transport: 'AIR' | 'SEA' | 'COURIER'
  vessel_flight_no?: string
  sailing_date?: Date
  
  // Invoice
  invoice_number: string
  invoice_date: Date
  currency: string
  exchange_rate: number
  total_fob_value: number                 // USD
  total_fob_value_inr: number
  
  // Items (Per Invoice = Per Vendor Group)
  items: SBItem[]
  
  // Export Scheme
  export_scheme?: 'RODTEP' | 'MEIS' | 'ROSCTL'
  scheme_rate_percent?: number
  scheme_amount_inr?: number
  
  // E-commerce Export (if applicable)
  is_ecommerce_export: boolean            // B2C, value ≤ $25k
  ecommerce_portal: 'BHARATBAZAAR'
  payment_gateway: 'STRIPE' | 'RAZORPAY'
  purpose_code: string                    // P0101 (Goods sold), P0102 (Services), etc.
  
  // Declaration
  declaration: "I/We declare that the particulars..."
  authorized_signatory: SignatoryDetails
}

interface SBItem {
  line_number: number
  product_description: string
  hs_code: string                         // 8-digit
  quantity: number
  unit: string
  unit_rate: number                       // FOB per unit (USD)
  total_fob_value: number                 // USD
  origin_country: 'IN'
  gross_weight_kg: number
  net_weight_kg: number
  export_incentive?: {
    scheme: string
    rate: number
    amount: number
  }
}
```

### Shipping Bill Tracking
```typescript
interface ShippingBillTracking {
  sb_number: string
  sb_date: Date
  status: 'FILED' | 'ASSESSED' | 'QUERY_RAISED' | 'EXAMINATION' | 'LEO_GRANTED' | 'LEO_DENIED' | 'CANCELLED'
  leo_date?: Date                         // Let Export Order Date
  leo_number?: string
  query_details?: string
  examination_percentage?: number
  duty_refund_claimed?: boolean
  last_updated: Date
  source: 'CHA_PORTAL' | 'ICEGATE_API' | 'WEBHOOK'
}
```

---

## 5. Bank Realization & BRC/FIRC

### Foreign Inward Remittance Certificate (FIRC) / Bank Realization Certificate (BRC)
**Required For:** GST Refund (RFD-01), Export Incentive Claims, RBI Compliance

```typescript
interface BankRealization {
  order_id: string
  invoice_number: string
  shipping_bill_number: string
  shipping_bill_date: Date
  
  // Bank Details
  bank_name: string
  ad_code: string
  firc_number: string                     // Bank's FIRC reference
  firc_date: Date
  
  // Remittance
  amount_fcy: number                      // Foreign currency (USD, EUR, etc.)
  currency: string
  exchange_rate: number                   // Bank's TT buying rate
  amount_inr: number                      // INR credited
  purpose_code: string                    // P0101, P0102, etc.
  remittance_date: Date                   // Date funds credited
  
  // Buyer
  remitter_name: string
  remitter_country: string
  
  // Verification
  verified: boolean
  verified_at?: Date
  verified_by: 'AUTO_MATCH' | 'MANUAL'    // Auto-match by amount + date + SB
}
```

### Auto-Matching Logic
```typescript
async function autoMatchBRC() {
  // 1. Get unrealized export orders (LEO granted, no BRC)
  const orders = await getUnrealizedExportOrders()
  
  // 2. Get bank statement (via API / CSV upload)
  const bankTxns = await getBankTransactions(last30Days)
  
  for (const order of orders) {
    const expectedInr = order.export_details.total_fob_value_inr
    
    // Match: Amount ± 1%, Date within 90 days of LEO, Purpose Code match
    const match = bankTxns.find(txn => 
      Math.abs(txn.amount - expectedInr) / expectedInr < 0.01 &&
      txn.date >= order.export_details.let_export_order_date &&
      txn.date <= addDays(order.export_details.let_export_order_date, 90) &&
      txn.purpose_code === order.export_details.purpose_code
    )
    
    if (match) {
      await createBankRealization({
        order_id: order.id,
        ...match,
        verified: true,
        verified_at: new Date(),
        verified_by: 'AUTO_MATCH'
      })
      
      // Update order
      await updateOrderExportDetails(order.id, {
        bank_realization_date: match.date,
        firc_number: match.firc_number,
        realization_status: 'REALIZED'
      })
    }
  }
}
```

### RBI 9-Month Realization Rule
- **Rule:** Export proceeds must be realized within 9 months from date of export (LEO date)
- **Monitoring:** Dashboard alert at 6 months, 8 months, 9 months
- **Action:** Follow up with buyer, escalate to bank, report to RBI if needed

---

## 6. GST Export Refund (RFD-01)

### Eligibility Criteria
| Condition | Check |
|-----------|-------|
| **Zero-rated Supply** | Export of goods (Section 16 IGST Act) |
| **Payment Received** | Foreign exchange realized (BRC/FIRC) |
| **Shipping Bill Filed** | LEO granted (Shipping Bill Number exists) |
| **GST Returns Filed** | GSTR-1 (Table 6A), GSTR-3B for the period |
| **No Tax Paid** | Export on LUT/Bond (no IGST paid) OR IGST paid + Refund |

### Refund Data Preparation (Monthly)
```typescript
interface GSTRefundData {
  financial_year: string                  // 2026-27
  month: string                           // 'DEC'
  
  // LUT/Bond Details
  lut_arn: string                         // LUT Acknowledgement Reference Number
  lut_valid_from: Date
  lut_valid_to: Date
  
  // Export Invoices (Table 6A GSTR-1)
  export_invoices: [{
    invoice_number: string
    invoice_date: Date
    shipping_bill_number: string
    shipping_bill_date: Date
    port_code: string                     // e.g., INBOM1
    total_invoice_value: number           // INR
    total_invoice_value_fcy: number       // USD/EUR/etc.
    currency: string
    exchange_rate: number
    igst_paid: number                     // 0 if LUT, >0 if IGST paid
    igst_refund_claimed: number
    let_export_order_date: Date
    bank_realization_date?: Date
    firc_number?: string
    realization_status: 'PENDING' | 'REALIZED' | 'OVERDUE'
  }]
  
  // Summary
  total_export_value: number
  total_igst_refund_claimed: number
  total_igst_paid: number
  net_refund_claimable: number
}
```

### RFD-01 Filing Process
```
1. Monthly: Generate GSTRefundData (JSON → Excel for CA)
2. CA Verifies: Matches GSTR-1, GSTR-3B, Shipping Bills, BRCs
3. CA Files: RFD-01 on GST Portal (with ARN)
4. Platform Tracks: RFD-01 ARN, Status (Pending/Processing/Sanctioned/Rejected)
5. On Sanction: Refund credited to bank account → Record in ledger
```

### Export Incentive Tracking (RoDTEP, RoSCTL, MEIS)
```typescript
interface ExportIncentiveClaim {
  scheme: 'RODTEP' | 'ROSCTL' | 'MEIS' | 'NONE'
  shipping_bill_number: string
  shipping_bill_date: Date
  hs_code: string
  rate_percent: number                    // e.g., 2.5%
  base_value_inr: number                  // FOB value in INR
  incentive_amount_inr: number
  status: 'AUTO_CALCULATED' | 'FILED' | 'SCRIP_ISSUED' | 'ENCASHED' | 'REJECTED'
  scrip_number?: string                   // e-Reward Scrip number
  scrip_issue_date?: Date
  scrip_expiry_date?: Date
  encashment_value?: number               // If sold
}
```

---

## 7. Country-Specific Requirements

### United States
| Requirement | Implementation |
|-------------|----------------|
| **EORI/Importer Number** | Collect at checkout (EIN/SSN) |
| **FDA Prior Notice** | For food/supplements (auto-generate via FDA API) |
| **Lacey Act Declaration** | For wood/plants (auto-check HS code) |
| **Textile Visa** | For textiles (check quota, auto-apply if needed) |
| **CBP Entry Type** | Section 321 (≤$800) → Automated; Formal (>$800) → Broker |

### European Union
| Requirement | Implementation |
|-------------|----------------|
| **EORI Number** | Mandatory for importer (collect at checkout) |
| **IOSS (Import One Stop Shop)** | Platform registers for IOSS → Collect VAT at checkout → Remit monthly |
| **CBAM (Carbon Border)** | For steel/aluminum/cement (check HS code, auto-calculate) |
| **Deforestation Regulation (EUDR)** | For wood, coffee, cocoa, cattle, soy, palm, rubber (due diligence statement) |
| **VAT** | IOSS for ≤€150; Standard VAT for >€150 (buyer pays at delivery) |

### UAE / GCC
| Requirement | Implementation |
|-------------|----------------|
| **TRN (Tax Registration)** | Collect at checkout |
| **Certificate of Origin** | Mandatory for preferential duty (India-UAE CEPA) |
| **Halal Certificate** | For food/cosmetics (vendor provides) |
| **SASO/ESMA** | For regulated products (check HS code) |
| **Customs Valuation** | Transaction value method (invoice value accepted) |

### Australia / New Zealand
| Requirement | Implementation |
|-------------|----------------|
| **ABN / NZBN** | Collect at checkout |
| **Biosecurity** | Strict for food, plants, animal products (phytosanitary/vet certs) |
| **GST** | AUD 1,000 threshold (Platform registers, collects, remits) |
| **AQIS/DAFF** | Import permit may be needed (auto-check) |

---

## 8. Compliance Dashboard (Admin)

### Export Compliance Overview
| Widget | Metric |
|--------|--------|
| **Orders Pending Docs** | Count of export orders without Commercial Invoice |
| **Shipping Bills Filed** | This week / This month / Pending LEO |
| **LEO Granted (Avg Days)** | Target: < 3 days |
| **BRC/FIRC Pending** | Orders > 30 days post-LEO without realization |
| **9-Month Rule Alerts** | Orders at 6/8/9 months without realization |
| **GST Refund Status** | RFD-01 Filed, Pending, Sanctioned, Rejected (by month) |
| **Incentive Claims** | RoDTEP/RoSCTL calculated, filed, scrip issued |
| **Restricted Items Blocked** | Count of product create attempts blocked |

### Per-Order Compliance Timeline
```
Order Placed (Dec 10)
    │
    ├─▶ Commercial Invoice Generated (Dec 10) ✅
    ├─▶ Packing List Generated (Dec 10) ✅
    ├─▶ COO Generated (Dec 10) ✅
    ├─▶ Shipping Bill Filed by CHA (Dec 11) ✅
    ├─▶ LEO Granted (Dec 13) ✅
    ├─▶ Shipment Departed (Dec 14) ✅
    ├─▶ Delivered to Buyer (Dec 18) ✅
    ├─▶ BRC/FIRC Received (Jan 15) ✅
    ├─▶ GSTR-1 Filed (Jan 11) ✅
    ├─▶ RFD-01 Filed (Feb 15) ⏳
    └─▶ Refund Sanctioned (Mar 20) ⏳
```

---

## 9. Automated Compliance Checks (Cron Jobs)

| Job | Frequency | Action |
|-----|-----------|--------|
| **HS Code Validation** | On product create/update | Block prohibited, warn on license-required |
| **License Expiry Check** | Daily | Alert vendor 30/15/7 days before expiry |
| **Shipping Bill Filing** | On label generation | Push data to Courier/CHA API |
| **LEO Status Sync** | Every 4 hours | Poll CHA/ICEGATE → Update order |
| **BRC/FIRC Matching** | Daily | Match bank statements to orders |
| **9-Month Realization Alert** | Daily | Flag orders at 180/240/270 days |
| **GST Refund Data Export** | Monthly (5th) | Generate Excel for CA |
| **Incentive Calculation** | On LEO granted | Calculate RoDTEP/RoSCTL per item |
| **Restricted Country Check** | On order create | Block if destination restricted for item |

---

## 10. Document Storage & Retention

| Document | Retention | Storage |
|----------|-----------|---------|
| Commercial Invoice | 7 years | S3 (versioned) + DB reference |
| Packing List | 7 years | S3 |
| Certificate of Origin | 7 years | S3 |
| Shipping Bill (SB) | 7 years | S3 + DB (SBN, Date, Status) |
| Let Export Order (LEO) | 7 years | S3 |
| BRC / FIRC | 7 years | S3 + DB (matched to order) |
| GST Returns (GSTR-1/3B) | 7 years | S3 |
| RFD-01 Applications | 7 years | S3 |
| Export Incentive Scrips | 7 years | S3 |
| Vendor Licenses (FSSAI, AYUSH, etc.) | 3 years post-expiry | S3 + DB |

---

## 11. Error Handling & Fallbacks

| Failure Point | Fallback |
|---------------|----------|
| **EasyPost API Down** | Local PDF template generation (pre-rendered) |
| **CHA/ICEGATE Unreachable** | Queue for retry (exponential backoff), manual filing SOP |
| **Bank Statement API Down** | Manual CSV upload → Auto-match |
| **RBI Rate API Down** | Use cached rate (max 24h old) + alert |
| **HS Code DB Outdated** | Quarterly manual update + vendor self-declaration |
| **License Verification API Down** | Accept vendor upload, mark "pending verification" |

---

## 12. SOP for Compliance Team

### Daily (30 min)
- [ ] Check Shipping Bill filing queue (any stuck?)
- [ ] Review LEO grants (update orders)
- [ ] Check BRC/FIRC auto-matches (verify 100%)
- [ ] Review 9-month alerts (contact buyers if needed)

### Weekly (2 hours)
- [ ] Reconcile Shipping Bills filed vs Orders shipped
- [ ] Verify incentive calculations (RoDTEP/RoSCTL)
- [ ] Update HS code database (DGFT notifications)
- [ ] Vendor license expiry report (send reminders)

### Monthly (4 hours)
- [ ] Generate GST Refund Data Pack → Send to CA
- [ ] File RFD-01 (via CA) → Track ARN
- [ ] Reconcile Export Incentive Scrips issued
- [ ] Audit 10 random export orders (docs complete?)

### Quarterly (1 day)
- [ ] Generate Form 16A for vendors
- [ ] Review country-specific regulation changes
- [ ] Update duty rate database (50+ countries)
- [ ] Compliance training for new vendors