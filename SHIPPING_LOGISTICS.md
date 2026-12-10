# Shipping & Logistics Specification

> **Unified Engine:** Single rate/label/tracking system for **Domestic (India)** + **International (Export)**

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    SHIPPING ORCHESTRATION LAYER                 │
│  (Medusa Shipping Module + Custom Rate/Label/Track Services)   │
└──────────────────────────────┬──────────────────────────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        ▼                      ▼                      ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│  SHIPROCKET   │    │  CLICKPOST    │    │   DIRECT      │
│  (Primary)    │    │  (Backup/Intl)│    │  CARRIERS     │
│               │    │               │    │  (Future)     │
│ • Domestic    │    │ • Intl focus  │    │ • DHL/FedEx   │
│ • Intl (220+) │    │ • Enterprise  │    │ • Aramex      │
│ • COD         │    │ • Better SLA  │    │ • India Post  │
│ • Cheapest    │    │ • Costlier    │    │ • Blue Dart   │
└───────────────┘    └───────────────┘    └───────────────┘
```

---

## Shipping Profiles (Admin Configurable)

### Profile Structure
```typescript
interface ShippingProfile {
  id: string
  name: string                          // "Standard Export", "Express India"
  type: 'vendor_managed' | 'platform_managed'
  vendor_id?: string                    // If vendor_managed
  zones: ShippingZone[]
  markup_percent: number                // Platform margin (10-20%)
  insurance_percent?: number            // Optional buyer insurance
  cod_enabled: boolean
  cod_max_amount: number                // Max COD per order
  free_shipping_threshold?: number      // Cart value for free shipping
  restricted_categories: string[]       // Categories not allowed
}
```

### Zone Configuration
```typescript
interface ShippingZone {
  id: string
  name: string                          // "India", "USA", "EU", "GCC", "Rest of World"
  countries: string[]                   // ISO2: ["IN"], ["US"], ["DE","FR","IT"...], ["AE","SA","QA"...]
  methods: ShippingMethod[]
}

interface ShippingMethod {
  id: string
  name: string                          // "Standard (5-7 days)", "Express (2-3 days)"
  provider: 'shiprocket' | 'clickpost' | 'dhl' | 'fedex' | 'indiapost' | 'self'
  service_level: 'express' | 'standard' | 'economy'
  carrier_account_id: string            // Shiprocket/ClickPost carrier ID
  pickup_postcode: string               // Vendor/warehouse pincode
  price_calculation: 'flat' | 'weight' | 'weight_slab' | 'api_realtime'
  flat_rate?: number                    // If flat
  weight_slabs?: WeightSlab[]           // If weight_slab
  api_config?: {
    shiprocket_channel_id: number
    clickpost_carrier_id: string
  }
  restrictions: {
    max_weight_kg: number
    max_dimensions_cm: { l: number; w: number; h: number }
    prohibited_categories: string[]
    cod_available: boolean
    cod_max_amount: number
  }
  estimated_days: { min: number; max: number }
}
```

### Weight Slabs (Example: India Domestic)
```json
[
  { "min_kg": 0, "max_kg": 0.5, "rate": 45 },
  { "min_kg": 0.5, "max_kg": 1, "rate": 65 },
  { "min_kg": 1, "max_kg": 2, "rate": 95 },
  { "min_kg": 2, "max_kg": 5, "rate": 145 },
  { "min_kg": 5, "max_kg": 10, "rate": 245 },
  { "min_kg": 10, "max_kg": 20, "rate": 395 },
  { "min_kg": 20, "max_kg": 30, "rate": 545 }
]
```

---

## Rate Calculation Flow

```
CART (Items with weight, dims, vendor_id, is_export)
         │
         ▼
GROUP BY VENDOR ORIGIN (pincode)
         │
         ▼
FOR EACH VENDOR GROUP:
  IF is_export:
    DESTINATION = Buyer Country
    CALL Shiprocket International API / ClickPost API
    → Returns: { rate, etd_days, carrier, duties_estimate, restrictions }
    ADD: Platform markup (15%), Insurance (optional 1-2%)
  ELSE (Domestic):
    DESTINATION = Buyer Pincode
    CALL Shiprocket Domestic API
    → Returns: { rate, etd_days, carrier, cod_available }
    ADD: Platform markup (10%), Free shipping if cart > threshold
         │
         ▼
AGGREGATE: Cheapest + Fastest per vendor group
         │
         ▼
DISPLAY TO BUYER:
  "Standard Shipping (5-7 days) — $12.50"
  "Express Shipping (2-3 days) — $28.00"
  "Free Shipping on orders > $99"
```

### API Payload Examples

**Shiprocket Domestic Rate Request:**
```json
{
  "pickup_postcode": "560001",
  "delivery_postcode": "110001",
  "weight": 1.2,
  "length": 20,
  "breadth": 15,
  "height": 10,
  "cod": 1500,
  "channel_id": 12345
}
```

**Shiprocket International Rate Request:**
```json
{
  "pickup_postcode": "560001",
  "country": "US",
  "state": "CA",
  "city": "Los Angeles",
  "postcode": "90001",
  "weight": 1.2,
  "length": 20,
  "breadth": 15,
  "height": 10,
  "contents": [
    { "description": "Cotton Scarf", "quantity": 1, "value": 25, "hs_code": "621420", "origin_country": "IN", "weight": 0.2 }
  ],
  "channel_id": 12346
}
```

---

## Label Generation & Manifest

### Trigger Points
| Event | Action | Sync/Async |
|-------|--------|------------|
| Payment Captured (Prepaid) | Create Shipment → Generate Label | Async (Job Queue) |
| Order Confirmed (COD) | Create Shipment → Generate Label | Async |
| Vendor Marks "Ready to Ship" (Vendor-managed) | Vendor prints from portal | On-demand |
| Bulk Orders (Admin) | Generate Manifest for Courier Pickup | Scheduled (Daily 4 PM) |

### Label Data (Per Shipment)
```typescript
interface ShipmentLabel {
  shipment_id: string
  order_id: string
  vendor_id: string
  awb_number: string                  // Air Waybill / Tracking Number
  carrier: string
  service_level: string
  label_url: string                   // PDF (4x6 thermal) + PNG (A4)
  manifest_url?: string               // For bulk pickup
  pickup_scheduled: boolean
  pickup_date?: string
  customs_documents?: {
    commercial_invoice_url: string
    packing_list_url: string
    certificate_of_origin_url?: string
  }
}
```

### Label Format Requirements
| Carrier | Label Size | Format | Copies |
|---------|------------|--------|--------|
| Shiprocket (Domestic) | 4x6 inch | PDF (thermal) | 2 (1 for pkg, 1 for manifest) |
| Shiprocket (Intl) | 4x6 inch | PDF | 3 (Pkg, Manifest, Customs) |
| ClickPost | 4x6 / A4 | PDF | Per carrier requirement |
| India Post | A4 | PDF | 2 |
| DHL/FedEx | 4x6 | PDF (EPL/ZPL) | 3 + Commercial Invoice |

---

## Tracking & Notifications

### Tracking Events (Normalized)
| Internal Status | Shiprocket Status | ClickPost Status | Buyer Notification |
|-----------------|-------------------|------------------|-------------------|
| `created` | `AWB Assigned` | `ORDER_CREATED` | — |
| `pickup_scheduled` | `Pickup Scheduled` | `PICKUP_SCHEDULED` | — |
| `picked_up` | `Picked Up` / `Shipment Collected` | `PICKED_UP` | ✅ SMS/Email: "Courier collected your package" |
| `in_transit` | `In Transit` / `Reached Hub` | `IN_TRANSIT` | Daily digest email |
| `customs_clearance` | `Customs Clearance` | `CUSTOMS_CLEARANCE` | ✅ SMS: "Cleared customs, out for delivery" |
| `out_for_delivery` | `Out for Delivery` | `OUT_FOR_DELIVERY` | ✅ SMS/WhatsApp: "Out for delivery today" |
| `delivered` | `Delivered` | `DELIVERED` | ✅ SMS/Email/WhatsApp: "Delivered! Rate us" |
| `returned` | `RTO Delivered` / `Returned` | `RETURNED` | ✅ Email: "Return initiated, refund in 5-7 days" |
| `exception` | `Exception` / `Delivery Failed` | `EXCEPTION` | ✅ SMS + Call (high value): "Delivery issue" |

### Webhook Handling
```typescript
// POST /webhooks/shiprocket/tracking
{
  "awb": "1234567890",
  "status": "DELIVERED",
  "status_code": 7,
  "status_description": "Delivered",
  "delivered_date": "2026-12-10 14:30:00",
  "receiver_name": "John Doe"
}

// Processing:
1. Verify webhook signature (HMAC)
2. Find Shipment by AWB
3. Update status, add event to timeline
4. If delivered → Trigger order.delivered workflow
5. If exception → Create support ticket, notify buyer
6. Emit ShipmentUpdated event for real-time UI
```

---

## Domestic (India) Specifics

### COD (Cash on Delivery)
| Aspect | Implementation |
|--------|----------------|
| **Availability** | Pincode-level check via Shiprocket API |
| **Max Amount** | ₹50,000 (configurable per carrier) |
| **Remittance** | Shiprocket collects → Remits weekly (T+7) |
| **Reconciliation** | Weekly CSV import → Match AWB → Update Order.payment_status |
| **Refund (COD)** | Buyer returns → Platform initiates Razorpay refund to buyer UPI/bank |

### E-Way Bill (Interstate >₹50k)
| Trigger | Action |
|---------|--------|
| Order value > ₹50,000 AND Inter-state | Auto-generate E-Way Bill via NIC API |
| Part of shipment | Include E-Way Bill number on label/manifest |
| Validity | 1 day per 200km (auto-calculated) |

### Pincode Serviceability
- **Pre-check:** PDP shows "Delivers to your pincode" (Shiprocket serviceability API)
- **Checkout:** Validates serviceability before showing COD/Prepaid options
- **Cache:** 24h TTL in Redis

---

## International (Export) Specifics

### Customs Documentation (Per Shipment)
| Document | Generated By | When | Copies |
|----------|--------------|------|--------|
| **Commercial Invoice** | Platform (EasyPost template) | Label generation | 3 (Customs, Buyer, Carrier) |
| **Packing List** | Platform | Label generation | 2 (Customs, Carrier) |
| **Certificate of Origin** | Platform (Chamber template) | If required by destination | 2 |
| **Shipping Bill (SB)** | Courier / CHA (ICEGATE) | At export port | Electronic |
| **ARE-1 / ARE-3** | Vendor (if manufacturer) | For GST refund | Vendor retains |

### Commercial Invoice Fields (Mandatory)
```typescript
interface CommercialInvoice {
  // Exporter (Vendor)
  exporter: { name, address, gstin, iec, pan, phone, email }
  // Importer (Buyer)
  importer: { name, address, phone, email, tax_id? }
  // Shipment
  invoice_number: string              // EXP-YYYYMMDD-XXXX
  invoice_date: string
  currency: string                    // USD/EUR/GBP/etc.
  exchange_rate: number               // RBI rate on invoice date
  incoterm: 'DDP' | 'DAP' | 'CIF'     // Platform default: DDP (duties paid)
  // Items
  items: [{
    description: string
    hs_code: string                   // 8-digit
    quantity: number
    unit: 'PCS' | 'KG' | 'MTR' | 'LTR'
    unit_price: number                // In invoice currency
    total_price: number
    origin_country: 'IN'
    gross_weight_kg: number
    net_weight_kg: number
  }]
  // Totals
  total_invoice_value: number
  total_packages: number
  total_gross_weight_kg: number
  total_net_weight_kg: number
  // Declaration
  declaration: "We hereby certify that the goods are of Indian origin..."
  authorized_signatory: { name, designation, signature_image }
}
```

### HS Code Management
| Feature | Implementation |
|---------|----------------|
| **Master Table** | 8-digit HSN with description, GST rate, export restriction flag |
| **Auto-Suggest** | ML model (TF.js) on product title/category → Top 3 HS codes |
| **Validation** | Cross-check DGFT prohibited/restricted list on product create |
| **Country Duty Rates** | Store duty % per HS code per country (50+ countries) |
| **Quarterly Update** | Manual review + WCO/HS updates |

### Duty & Tax Calculation (Landed Cost)
```
LANDED_COST = Product_Price
  + International_Shipping
  + Insurance (optional)
  + Import_Duty (HS_Code × Country_Rate × CIF_Value)
  + GST/VAT (Country_Rate × (CIF + Duty))
  + Customs_Broker_Fee (if applicable)
  + Platform_Service_Fee (2-3%)
```
- **Displayed at Checkout** (DDP model)
- **Collected from Buyer** via Stripe
- **Remitted by Courier** (DHL/FedEx/Aramex advance pay, invoice platform monthly)

### Restricted / Prohibited Items (Export)
| Category | Restriction | Action |
|----------|-------------|--------|
| Wildlife products (ivory, skins) | Prohibited (Wildlife Protection Act) | Block at product create |
| Antiques >100 years | Prohibited (Antiquities Act) | Block |
| Narcotics / Psychotropics | Prohibited (NDPS Act) | Block |
| Certain seeds/plants | Phytosanitary Cert Required | Require license upload |
| Meat/dairy | Veterinary Cert Required | Block (cold chain complex) |
| Chemicals (Schedule) | License Required | Require license upload |
| **Platform Policy** | No alcohol, tobacco, weapons, adult | Block |

---

## Shipping Provider Configurations

### Shiprocket (Primary)
| Config | Value |
|--------|-------|
| **Base URL** | `https://apiv2.shiprocket.in/v1/external` |
| **Auth** | Token (email/password → JWT, 10-day expiry) |
| **Domestic Channels** | Surface, Air, Express (configured per zone) |
| **International Channels** | SRX-Intl, DHL, FedEx, Aramex, India Post |
| **COD** | Enabled for domestic channels |
| **Webhooks** | `AWB_ASSIGNED`, `PICKUP_SCHEDULED`, `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `RTO_INITIATED`, `RTO_DELIVERED`, `EXCEPTION` |
| **Rate Limit** | 60 req/min (cache rates 1hr) |

### ClickPost (Backup / Enterprise Intl)
| Config | Value |
|--------|-------|
| **Base URL** | `https://api.clickpost.in/v2` |
| **Auth** | API Key + Secret |
| **Strengths** | Better intl tracking, proactive alerts, dedicated support |
| **Use Case** | High-value export orders (>$200), EU/US/GCC |
| **Webhooks** | Similar to Shiprocket + `CUSTOMS_CLEARANCE`, `DUTY_PAID` |

### India Post (Economy Option)
| Config | Value |
|--------|-------|
| **API** | `https://api.indiapost.gov.in` (or Shiprocket channel) |
| **Use Case** | Lightweight (<2kg), non-urgent, cost-sensitive |
| **Tracking** | Limited (only major events) |
| **COD** | Yes (max ₹10,000) |

---

## Returns & Reverse Logistics

### Domestic Returns
| Flow | Details |
|------|---------|
| **Initiation** | Buyer requests → Auto-approve (if policy) → Vendor notified |
| **Pickup** | Shiprocket reverse pickup scheduled (T+1) |
| **Refund** | On pickup scan (instant for prepaid) / On receipt (COD) |
| **Cost** | Buyer-paid (configurable) or Platform-paid (defective) |
| **Vendor Impact** | Commission reversed, return shipping charged if vendor fault |

### International Returns
| Flow | Details |
|------|---------|
| **Initiation** | Buyer requests → Admin approves (case-by-case) |
| **Label** | Platform generates return label (DHL/FedEx/Aramex) |
| **Shipping** | Buyer drops at carrier point / Courier pickup |
| **Customs** | Re-import to India → Platform handles (vendor not involved) |
| **Refund** | On receipt at India warehouse → Inspection → Refund |
| **Cost** | Buyer bears (unless defective) — shown at request time |
| **Timeline** | 14-30 days |

---

## Cost Model & Pricing

### Platform Shipping Markup
| Channel | Markup | Rationale |
|---------|--------|-----------|
| **Domestic** | 10% | Covers ops, support, tech |
| **International** | 15% | Covers customs ops, duty advance, risk |
| **Express** | +5% on base | Premium service |
| **Insurance** | 1.5% of declared value | Optional buyer add-on |

### Estimated Shipping Costs (Indicative)
| Route | Weight | Standard | Express |
|-------|--------|----------|---------|
| Bangalore → Delhi (India) | 1 kg | ₹85 | ₹145 |
| Bangalore → Mumbai (India) | 5 kg | ₹185 | ₹320 |
| Bangalore → New York (USA) | 1 kg | $18 | $35 |
| Bangalore → London (UK) | 1 kg | $22 | $42 |
| Bangalore → Dubai (UAE) | 1 kg | $15 | $28 |
| Bangalore → Sydney (AUS) | 1 kg | $25 | $48 |

*Actual rates via API at checkout.*

---

## Monitoring & Alerts

| Metric | Target | Alert Threshold |
|--------|--------|-----------------|
| **Label Generation Success** | 99.9% | < 99% |
| **Rate API Latency (p95)** | < 800ms | > 2s |
| **Tracking Sync Delay** | < 5 min | > 15 min |
| **Pickup Success Rate** | > 95% | < 90% |
| **Delivery Success Rate** | > 97% | < 95% |
| **RTO Rate (Domestic)** | < 8% | > 12% |
| **Customs Hold Rate (Export)** | < 3% | > 5% |
| **COD Remittance Delay** | T+7 | > T+10 |

---

## Future Enhancements (Post-Launch)

| Feature | Timeline | Value |
|---------|----------|-------|
| **Multi-Warehouse Allocation** | Month 6+ | Reduce shipping cost/time |
| **Direct Carrier Contracts** | Month 9+ | Better rates, dedicated support |
| **Automated Duty Reclamation** | Month 12+ | Refund duties on returns |
| **Carbon Footprint Tracking** | Month 12+ | Sustainability reporting |
| **Buyer Shipping Preferences** | Month 6+ | Save preferred carrier/speed |
| **Vendor Shipping Analytics** | Month 6+ | Optimize packaging/origin |