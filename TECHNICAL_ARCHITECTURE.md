# Technical Architecture

## Stack Decision: Medusa v2 + Next.js (Headless)

### Why This Stack?
| Requirement | Medusa v2 + Next.js | Shopify Plus | WooCommerce | Custom Build |
|-------------|---------------------|--------------|-------------|--------------|
| Multi-vendor marketplace | ✅ Native modules | ❌ Apps only ($$$) | ❌ Plugins fragile | ✅ Full control |
| Multi-currency + auto FX | ✅ Core feature | ✅ | ⚠️ Plugin | ✅ |
| Export compliance (customs docs, HS codes) | ✅ Extensible core | ❌ Not built-in | ❌ Not built-in | ✅ |
| GST + India tax compliance | ✅ Custom modules | ❌ Limited | ⚠️ Plugins | ✅ |
| Vendor portal (shared backend) | ✅ Same API | ❌ Separate app | ❌ Separate | ✅ |
| Ownership / no platform risk | ✅ MIT License | ❌ Locked in | ✅ GPL | ✅ |
| Cost (Year 1) | ~$5k infra + dev | $27k+ license + fees | $2k+ plugins + dev | $100k+ |
| Team hiring | Node/React developers | Shopify experts | WP/PHP devs | Full stack |

**Decision:** Medusa v2 (headless commerce) + Next.js 14 (App Router) + TypeScript

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            BUYER STOREFRONT (Next.js)                       │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐  │
│  │  Global     │ │  India      │ │  Checkout   │ │  Account / Orders   │  │
│  │  (USD/EUR/  │ │  (INR, COD, │ │  (Stripe +  │ │  (PWA, i18n, RTL)   │  │
│  │   GBP...)   │ │   UPI)      │ │   Razorpay) │ │                     │  │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────────┬──────────┘  │
└─────────┼────────────────┼────────────────┼─────────────────┼─────────────┘
          │                │                │                 │
          ▼                ▼                ▼                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          MEDUSA v2 BACKEND (Node.js/TypeScript)             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐  │
│  │  Catalog    │ │  Orders     │ │  Customers  │ │  Promotions/Pricing │  │
│  │  (Products, │ │  (Cart,     │ │  (Auth,     │ │  (Multi-currency,   │  │
│  │   Variants, │ │   Checkout, │ │   Groups,   │ │   Tax-inclusive/    │  │
│  │   Categories)│ │   Returns)  │ │   Addresses)│ │   exclusive)        │  │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────────┬──────────┘  │
│         │               │               │                │
│  ┌──────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐ ┌────────▼────────┐   │
│  │  Vendor     │ │  Shipping   │ │  Payments   │ │  Customs/Export │   │
│  │  Module     │ │  Module     │ │  Module     │ │  Module         │   │
│  │  (Onboard,  │ │  (Shiprocket│ │  (Stripe,   │ │  (HS Codes,     │   │
│  │   Catalog,  │ │   ClickPost,│ │   Razorpay, │ │   Commercial    │   │
│  │   Payouts)  │ │   Rates)    │ │   RazorpayX)│ │   Invoice, COO) │   │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └────────┬────────┘   │
└─────────┼────────────────┼────────────────┼────────────────┼─────────────┘
          │                │                │                │
          ▼                ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              EXTERNAL SERVICES                              │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐  │
│  │ PostgreSQL │ │ Redis      │ │ Meilisearch│ │ S3/R2      │ │ Webhooks │  │
│  │ (Primary)  │ │ (Cache,    │ │ (Search)   │ │ (Assets)   │ │ (Events) │  │
│  │            │ │  Sessions) │ │            │ │            │ │          │  │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘ └──────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Models (Core Entities)

### Product & Catalog
```typescript
// Extended from Medusa Product
interface Product {
  id: string
  title: string
  handle: string
  description: string
  subtitle?: string
  is_exportable: boolean          // Can ship internationally
  is_domestic: boolean            // Can ship within India
  hs_code: string                 // 8-digit HSN code (mandatory for export)
  origin_country: string          // "IN" for India
  manufacturer?: string
  certifications?: string[]       // ["FSSAI", "Organic", "ISO"]
  export_compliance?: {
    requires_license: boolean
    license_type?: string         // "FSSAI", "AYUSH", "Phytosanitary"
    license_number?: string
    restricted_countries?: string[]
  }
  domestic_compliance?: {
    gst_rate: number              // 0, 5, 12, 18, 28
    hsn_code: string              // 6/8 digit for India
    is_exempt: boolean
  }
  shipping_profile: ShippingProfile
  vendor_id: string
  metadata: Record<string, any>
}

interface ProductVariant {
  id: string
  product_id: string
  title: string
  sku: string
  barcode?: string
  inventory_quantity: number
  manage_inventory: boolean
  allow_backorder: boolean
  weight: number                  // grams (for shipping calc)
  dimensions?: { l: number; w: number; h: number } // cm
  prices: PriceSet[]              // Multi-currency prices
  export_price_adjustment?: number // % markup for export
  domestic_price_adjustment?: number // % markup for domestic
}
```

### Vendor / Supplier
```typescript
interface Vendor {
  id: string
  user_id: string                 // Medusa User
  company_name: string
  gstin: string                   // GSTIN (validated via GST API)
  pan: string
  iec?: string                    // If vendor exports directly
  address: Address                // Registered address
  bank_account: BankAccount       // For RazorpayX payouts
  kyc_status: 'pending' | 'verified' | 'rejected'
  kyc_documents: {
    gst_certificate: string
    pan_card: string
    cancelled_cheque: string
    authorized_signatory_id: string
  }
  commission_rate: number         // Platform commission %
  payout_schedule: 'weekly' | 'biweekly' | 'monthly'
  fulfillment_type: 'own_inventory' | 'dropship' | 'marketplace'
  shipping_origin: Address        // Where they ship from
  capabilities: {
    export_ready: boolean
    domestic_ready: boolean
    cod_supported: boolean
    max_order_weight_kg: number
  }
  ratings: {
    avg_rating: number
    total_orders: number
    on_time_ship_rate: number
  }
}
```

### Order (Unified Domestic + Export)
```typescript
interface Order {
  id: string
  display_id: number
  customer_id: string
  email: string
  currency_code: string           // "USD", "INR", "EUR", etc.
  region_id: string               // Determines tax, shipping, payment
  sales_channel_id: string        // "global-web" | "india-web"
  
  // Line items with vendor split
  items: OrderLineItem[]
  
  // Shipping
  shipping_address: Address
  shipping_method_id: string
  shipping_total: number
  shipping_tax_total: number
  
  // Tax (GST for domestic, zero for export)
  tax_total: number
  tax_lines: TaxLine[]            // GST breakdown (CGST/SGST/IGST)
  
  // Export-specific
  is_export: boolean
  export_details?: {
    iec_number: string
    ad_code: string
    hs_codes: string[]            // Per line item
    commercial_invoice_url: string
    packing_list_url: string
    certificate_of_origin_url?: string
    shipping_bill_number?: string
    shipping_bill_date?: string
    let_export_order_date?: string
  }
  
  // Payment
  payment_status: 'pending' | 'captured' | 'refunded' | 'partially_refunded'
  payment_collections: PaymentCollection[]
  
  // Vendor payouts (split per vendor)
  vendor_payouts: VendorPayout[]
  
  // Status
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned'
  fulfillment_status: 'not_fulfilled' | 'partially_fulfilled' | 'fulfilled'
}

interface OrderLineItem {
  id: string
  variant_id: string
  vendor_id: string
  quantity: number
  unit_price: number              // In order currency
  total: number
  tax_lines: TaxLine[]
  is_export: boolean
  hs_code: string
  origin_country: string
  vendor_commission: number
  vendor_payout_amount: number    // After commission
}
```

### Shipping & Logistics
```typescript
interface ShippingProfile {
  id: string
  name: string
  type: 'vendor_managed' | 'platform_managed'
  zones: ShippingZone[]
}

interface ShippingZone {
  id: string
  name: string                    // "India", "USA", "EU", "Rest of World"
  countries: string[]             // ISO2 codes
  methods: ShippingMethod[]
}

interface ShippingMethod {
  id: string
  name: string
  provider: 'shiprocket' | 'clickpost' | 'dhl' | 'fedex' | 'indiapost' | 'self'
  service_level: 'express' | 'standard' | 'economy'
  estimated_days_min: number
  estimated_days_max: number
  price_calculation: 'flat' | 'weight' | 'weight_slab' | 'api_realtime'
  flat_rate?: number
  weight_slabs?: WeightSlab[]
  api_config?: {
    carrier_account_id: string
    pickup_postcode: string
  }
  restrictions?: {
    max_weight_kg: number
    max_dimensions_cm: { l: number; w: number; h: number }
    prohibited_categories: string[]
    cod_available: boolean
    cod_max_amount: number
  }
}

interface Shipment {
  id: string
  order_id: string
  vendor_id: string
  tracking_number: string
  carrier: string
  service_level: string
  status: 'created' | 'pickup_scheduled' | 'picked_up' | 'in_transit' | 'customs' | 'delivered' | 'returned' | 'exception'
  label_url: string
  manifest_url?: string
  customs_documents?: {
    commercial_invoice: string
    packing_list: string
    certificate_of_origin?: string
  }
  events: ShipmentEvent[]
  rates: {
    base: number
    fuel_surcharge: number
    customs_duties_paid?: number
    total: number
  }
}
```

---

## API Integration Points

### Payment Gateways
| Gateway | Purpose | Integration Method |
|---------|---------|-------------------|
| **Stripe** | Global buyer payments (cards, wallets, local methods) | Medusa Payment Provider Module |
| **Razorpay** | India buyer payments (UPI, NetBanking, Cards, COD) | Medusa Payment Provider Module |
| **RazorpayX** | Vendor payouts (INR, bulk, scheduled) | Custom Medusa Module + Webhooks |
| **Stripe Connect** | Future: Vendor payouts in foreign currency | Custom Module |

### Shipping Aggregators
| Service | Coverage | Integration |
|---------|----------|-------------|
| **Shiprocket** | India domestic + 220+ countries | REST API (rates, labels, tracking, manifests) |
| **ClickPost** | Enterprise-grade, better intl support | REST API + Webhooks |
| **NimbusPost** | Competitive rates, good support | REST API |

### Customs & Compliance
| Service | Purpose | Integration |
|---------|---------|-------------|
| **EasyPost / Shippo** | Commercial invoice generation, customs forms | REST API |
| **DGFT API** | IEC validation, RCMC verification | Government API (limited) |
| **GSTN API** | GSTIN validation, e-invoice generation | GSP (ASP) integration |
| **CurrencyLayer / exchangerate.host** | Daily FX rates for multi-currency pricing | REST API (cron job) |

### Search & Discovery
| Service | Purpose |
|---------|---------|
| **Meilisearch** | Typo-tolerant search, faceted filtering, synonyms for Indian product names |
| **Algolia** | Alternative if Meilisearch scaling issues |

---

## Infrastructure & Deployment

### Environments
| Environment | Purpose | URL | Database |
|-------------|---------|-----|----------|
| **Local** | Development | http://localhost:3000 (storefront), :9000 (admin) | Docker Postgres |
| **Staging** | QA, client demos | https://staging.bharatbazaar.com | Railway/Neon Postgres |
| **Production** | Live traffic | https://bharatbazaar.com | Railway/Neon Postgres (HA) |

### Hosting (Recommended)
| Component | Provider | Est. Monthly Cost |
|-----------|----------|-------------------|
| **Storefront (Next.js)** | Vercel Pro | $20 + bandwidth |
| **Medusa Backend** | Railway / Render / Fly.io | $50-150 |
| **PostgreSQL** | Neon / Railway / Supabase | $20-100 |
| **Redis** | Railway / Upstash | $10-30 |
| **Meilisearch** | Meilisearch Cloud / Railway | $30-100 |
| **Object Storage (Assets)** | Cloudflare R2 / AWS S3 | $5-20 |
| **Monitoring** | Sentry + Logtail / Datadog | $50-200 |
| **Email (Transactional)** | Resend / SendGrid | $20-50 |
| **Total** | | **~$250-700/mo** |

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main, staging]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test:unit
      - run: npm run test:e2e

  deploy-staging:
    needs: test
    if: github.ref == 'refs/heads/staging'
    runs-on: ubuntu-latest
    steps:
      - run: npx vercel --token=${{ secrets.VERCEL_TOKEN }} --scope=team
      - run: railway up --environment staging

  deploy-production:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - run: npx vercel --prod --token=${{ secrets.VERCEL_TOKEN }}
      - run: railway up --environment production
```

---

## Security & Compliance

| Layer | Implementation |
|-------|----------------|
| **Authentication** | Medusa Auth (JWT) + NextAuth.js for storefront |
| **Authorization** | Role-based: admin, vendor, customer, support |
| **API Security** | Rate limiting (Redis), CORS, Helmet, API keys for webhooks |
| **Data Encryption** | TLS 1.3 everywhere, AES-256 at rest (managed DB) |
| **PII Protection** | Field-level encryption for PAN, GSTIN, bank details |
| **PCI DSS** | SAQ A via Stripe Elements / Razorpay Checkout (no card data touches our servers) |
| **DPDP/GDPR** | Consent management, data export/deletion endpoints, DPO contact |
| **Audit Logs** | All admin actions, payouts, compliance events logged to separate store |

---

## Monitoring & Observability

| Metric | Tool | Alert Threshold |
|--------|------|-----------------|
| **Uptime** | Better Uptime / Pingdom | <99.9% |
| **API Latency (p95)** | Sentry / Datadog | >2s |
| **Error Rate** | Sentry | >1% |
| **Order Success Rate** | Custom dashboard | <95% |
| **Payment Failure Rate** | Stripe/Razorpay dashboards | >5% |
| **Shipment Exception Rate** | Shiprocket/ClickPost | >3% |
| **Vendor Payout Failure** | RazorpayX webhooks | Any failure |
| **FX Rate Staleness** | Cron job monitor | >24h old |

---

## Development Standards

| Area | Standard |
|------|----------|
| **Language** | TypeScript (strict mode) |
| **Code Style** | ESLint (Airbnb) + Prettier |
| **Git** | Conventional Commits, trunk-based, PR reviews required |
| **Testing** | Unit: Vitest, Integration: Playwright, Contract: Pact |
| **Documentation** | OpenAPI/Swagger for Medusa APIs, Storybook for UI components |
| **Dependencies** | Renovate for updates, audit on every PR |

---

## Migration Path (If Starting Simpler)

| Phase | Approach | When to Migrate |
|-------|----------|-----------------|
| **MVP (Months 1-3)** | Medusa + Next.js on single server (Railway) | — |
| **Growth (Months 4-8)** | Separate DB, Redis, Meilisearch, CDN | >100 orders/day |
| **Scale (Months 9+)** | Kubernetes (EKS/GKE), read replicas, multi-region | >1000 orders/day, multi-team |

---

## Open Questions for Agency

1. **Medusa v2 stability** — Confirm production readiness for marketplace module
2. **Vendor payout flow** — RazorpayX vs. Stripe Connect for future international vendors
3. **Search scale** — Meilisearch vs. Algolia for 10k+ SKUs with Indian language synonyms
4. **Customs automation** — EasyPost vs. custom PDF generation for commercial invoices
5. **Multi-warehouse** — When to add inventory allocation logic (v1: single origin per vendor)