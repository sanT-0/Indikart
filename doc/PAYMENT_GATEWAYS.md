# Payment Gateway Integration Specification

> **Dual Gateway Strategy:** Stripe (Global buyers) + Razorpay (India buyers + Vendor payouts)

> **Implementation note (2026-12-19):** both gateways now have live drivers
> behind env keys — see `doc/API_DOCUMENTATION.md` (checkout routes, webhook
> providers) and `doc/ENVIRONMENT.md`. RazorpayX payout execution remains manual.
> This document is the original conceptual design spec.

---

## Gateway Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      CHECKOUT (Next.js)                             │
│  ┌─────────────────────┐              ┌─────────────────────────┐  │
│  │  GLOBAL BUYER       │              │  INDIA BUYER            │  │
│  │  (Non-INR currency) │              │  (INR currency)         │  │
│  │                     │              │                         │  │
│  │  Stripe Elements    │              │  Razorpay Checkout      │  │
│  │  • Cards            │              │  • UPI                  │  │
│  │  • Apple/Google Pay │              │  • Cards                │  │
│  │  • SEPA, iDEAL,     │              │  • NetBanking           │  │
│  │    Bancontact, etc. │              │  • Wallets (Paytm, etc) │  │
│  │  • Local methods    │              │  • COD                  │  │
│  └──────────┬──────────┘              └───────────┬─────────────┘  │
└─────────────┼─────────────────────────────────────┼────────────────┘
              │                                     │
              ▼                                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    MEDUSA PAYMENT MODULES                           │
│  ┌─────────────────────┐              ┌─────────────────────────┐  │
│  │  Stripe Provider    │              │  Razorpay Provider      │  │
│  │  (Medusa Core)      │              │  (Custom Module)        │  │
│  └──────────┬──────────┘              └───────────┬─────────────┘  │
└─────────────┼─────────────────────────────────────┼────────────────┘
              │                                     │
              ▼                                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    WEBHOOK HANDLERS                                 │
│  Stripe: payment_intent.succeeded, payment_intent.failed,          │
│          charge.refunded, dispute.created                          │
│  Razorpay: payment.captured, payment.failed, refund.processed,     │
│            order.paid (COD)                                        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Stripe Integration (Global Buyers)

### Supported Payment Methods by Region
| Region | Currency | Methods |
|--------|----------|---------|
| **USA** | USD | Cards, Apple Pay, Google Pay, ACH (future), Link |
| **Canada** | CAD | Cards, Apple Pay, Google Pay, Interac |
| **UK** | GBP | Cards, Apple Pay, Google Pay, Link |
| **EU** | EUR | Cards, Apple Pay, Google Pay, SEPA, iDEAL, Bancontact, EPS, Giropay, Przelewy24, Blik |
| **UAE/GCC** | AED/SAR/QAR | Cards, Apple Pay, Google Pay, Tamara (BNPL) |
| **Australia** | AUD | Cards, Apple Pay, Google Pay, Afterpay (BNPL) |
| **Singapore** | SGD | Cards, Apple Pay, Google Pay, GrabPay |
| **Global Fallback** | Any | Cards, Apple Pay, Google Pay |

### Stripe Configuration
```typescript
// medusa-config.ts
payment_providers: [
  {
    resolve: '@medusajs/medusa/payment-stripe',
    options: {
      api_key: process.env.STRIPE_SECRET_KEY,
      webhook_secret: process.env.STRIPE_WEBHOOK_SECRET,
      automatic_payment_methods: { enabled: true },
      capture: true,                          // Auto-capture
      payment_method_types: [                 // Dynamic per currency
        'card', 'apple_pay', 'google_pay',
        'sepa_debit', 'ideal', 'bancontact',
        'eps', 'giropay', 'p24', 'blik'
      ]
    }
  }
]
```

### Checkout Flow (Stripe)
```mermaid
sequenceDiagram
    Buyer->>Storefront: Cart → Checkout (Address, Shipping)
    Storefront->>Medusa: Create Payment Collection (amount, currency)
    Medusa->>Stripe: Create PaymentIntent (amount, currency, metadata)
    Stripe-->>Medusa: client_secret
    Medusa-->>Storefront: client_secret
    Storefront->>Stripe.js: confirmPayment(client_secret)
    Stripe->>Buyer: 3DS Challenge (if required)
    Stripe->>Stripe: Process Payment
    Stripe->>Medusa: Webhook: payment_intent.succeeded
    Medusa->>Medusa: Capture Payment Collection
    Medusa->>Order: Confirm Order → Release Fulfillment
    Medusa->>Storefront: Order Confirmed
```

### Webhook Events Handled
| Event | Action |
|-------|--------|
| `payment_intent.succeeded` | Capture payment collection, confirm order |
| `payment_intent.payment_failed` | Mark payment failed, release inventory hold |
| `charge.refunded` | Update order refund amount, notify buyer |
| `charge.dispute.created` | Create dispute record, alert admin |
| `payment_method.attached` | Save for future use (optional) |

### Multi-Currency Handling
```typescript
// Currency config (15 supported)
const SUPPORTED_CURRENCIES = [
  { code: 'USD', symbol: '$', locale: 'en-US', precision: 2 },
  { code: 'EUR', symbol: '€', locale: 'de-DE', precision: 2 },
  { code: 'GBP', symbol: '£', locale: 'en-GB', precision: 2 },
  { code: 'AED', symbol: 'د.إ', locale: 'ar-AE', precision: 2 },
  { code: 'SGD', symbol: 'S$', locale: 'en-SG', precision: 2 },
  { code: 'AUD', symbol: 'A$', locale: 'en-AU', precision: 2 },
  { code: 'CAD', symbol: 'C$', locale: 'en-CA', precision: 2 },
  { code: 'CHF', symbol: 'CHF', locale: 'de-CH', precision: 2 },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', precision: 0 },
  { code: 'INR', symbol: '₹', locale: 'en-IN', precision: 2 },  // Via Razorpay
]

// Price storage: Minor units (cents/paise) in DB
// Display: formatCurrency(amount, currency_code, locale)
```

### Stripe Fees (Indicative)
| Transaction Type | Fee |
|------------------|-----|
| **International Cards** | 2.9% + $0.30 |
| **European Cards** | 1.4% + €0.25 |
| **UK Cards** | 1.4% + £0.20 |
| **SEPA Direct Debit** | 0.8% (max €2) |
| **iDEAL / Bancontact** | €0.22 + 0.3% |
| **Currency Conversion** | 2% (if buyer pays in non-settlement currency) |
| **Dispute Fee** | $15 / €15 / £15 (won: refunded) |

---

## Razorpay Integration (India Buyers)

### Supported Payment Methods
| Method | Availability | Notes |
|--------|--------------|-------|
| **UPI** | 100% | Intent + Collect, QR Code |
| **Cards** | 100% | Visa, Mastercard, RuPay, Amex, Diners |
| **NetBanking** | 100% | 50+ banks |
| **Wallets** | 100% | Paytm, PhonePe, Amazon Pay, Mobikwik, Freecharge |
| **EMI** | 100% | Card EMI, Cardless EMI, BNPL (LazyPay, Simpl) |
| **COD** | Pincode-dependent | Max ₹50,000 |
| **PayLater** | Select | Postpe, ZestMoney |

### Razorpay Configuration
```typescript
// Custom Medusa Payment Provider: packages/medusa-payment-razorpay
export default class RazorpayProvider extends AbstractPaymentProvider {
  static identifier = 'razorpay'
  
  async initiatePayment(context: PaymentContext) {
    const order = await this.getOrder(context)
    const amount = Math.round(order.total * 100) // Paise
    
    const razorpayOrder = await this.razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: order.display_id.toString(),
      notes: { medusa_order_id: order.id },
      payment_capture: 1 // Auto-capture
    })
    
    return {
      id: razorpayOrder.id,
      data: { order_id: razorpayOrder.id, amount, currency: 'INR' }
    }
  }
  
  async capturePayment(payment: Payment) {
    // Auto-captured, but verify
    const rpPayment = await this.razorpay.payments.fetch(payment.data.id)
    if (rpPayment.status === 'captured') return { status: 'succeeded' }
    throw new Error('Payment not captured')
  }
  
  async refundPayment(payment: Payment, amount: number) {
    await this.razorpay.payments.refund(payment.data.id, { amount: amount * 100 })
    return { status: 'succeeded' }
  }
}
```

### Checkout Flow (Razorpay)
```mermaid
sequenceDiagram
    Buyer->>Storefront: Cart → Checkout (INR)
    Storefront->>Medusa: Create Payment Collection
    Medusa->>Razorpay: Create Order (amount, currency=INR)
    Razorpay-->>Medusa: order_id
    Medusa-->>Storefront: order_id, key_id
    Storefront->>Razorpay Checkout: Open(options: {order_id, prefill, theme})
    Buyer->>Razorpay: Select Method (UPI/Card/NetBanking/COD)
    Razorpay->>Bank/UPI: Process
    Razorpay->>Medusa: Webhook: payment.captured / order.paid (COD)
    Medusa->>Medusa: Capture Payment Collection
    Medusa->>Order: Confirm Order
    Medusa->>Storefront: Order Confirmed
```

### Webhook Events Handled
| Event | Action |
|-------|--------|
| `payment.captured` | Capture payment collection (prepaid) |
| `payment.failed` | Mark failed, release inventory |
| `order.paid` | COD order → Confirm order (payment_pending → authorized) |
| `refund.processed` | Update order refund |
| `payment.capture_failed` | Alert admin, manual intervention |

### Razorpay Fees (Indicative)
| Method | Fee |
|--------|-----|
| **UPI** | 0% (UPI 2.0) / 0.5% (legacy) |
| **Cards (Domestic)** | 2% + GST |
| **Cards (International)** | 3% + GST |
| **NetBanking** | 1.5% + GST (min ₹5) |
| **Wallets** | 2% + GST |
| **EMI** | 2.5% + GST |
| **COD** | ₹10-25 per order (collected from buyer) |
| **Settlement** | T+2 (Standard), T+1 (Express, extra 0.5%) |

---

## COD (Cash on Delivery) Flow

### Eligibility
```typescript
function isCODAvailable(cart: Cart, shippingAddress: Address): boolean {
  // 1. Currency must be INR
  if (cart.currency !== 'INR') return false
  
  // 2. Pincode serviceable for COD (Shiprocket API)
  const serviceability = await shiprocket.checkCODServiceability(
    shippingAddress.pincode
  )
  if (!serviceability.available) return false
  
  // 3. Order value within COD limit
  if (cart.total > serviceability.max_amount) return false
  
  // 4. No restricted categories in cart
  const hasRestricted = cart.items.some(item => 
    COD_RESTRICTED_CATEGORIES.includes(item.category)
  )
  if (hasRestricted) return false
  
  return true
}
```

### COD Order Lifecycle
```
Order Placed (payment_pending)
    │
    ▼
Vendor Ships (COD label generated)
    │
    ▼
Courier Delivers → Collects Cash
    │
    ▼
Shiprocket Remits (Weekly, T+7)
    │
    ▼
Platform Reconciles (CSV Import)
    │
    ▼
Order.payment_status = 'paid'
    │
    ▼
Vendor Payout Eligible (Next payout run)
```

### COD Reconciliation
```typescript
// Weekly cron: Every Monday 6 AM
async function reconcileCODRemittance() {
  const csv = await shiprocket.downloadCODRemittanceReport(lastWeek)
  
  for (const row of csv) {
    const order = await findOrderByAWB(row.awb)
    if (!order) continue
    
    if (row.status === 'DELIVERED' && row.cod_amount > 0) {
      // Mark payment captured
      await medusa.capturePayment(order.payment_collection_id, {
        amount: row.cod_amount * 100 // Paise
      })
      
      // Create payment collection record
      await createPaymentCollection({
        order_id: order.id,
        amount: row.cod_amount,
        currency: 'INR',
        provider: 'razorpay_cod',
        status: 'captured',
        metadata: { awb: row.awb, remittance_date: row.remittance_date }
      })
    }
  }
}
```

---

## Vendor Payouts (RazorpayX)

### Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                    PAYOUT ENGINE (Cron)                     │
│  1. Calculate pending payouts per vendor                    │
│  2. Deduct TDS (10% on commission + fees)                  │
│  3. Create RazorpayX Contact + Fund Account (if new)       │
│  4. Initiate Bulk Payout via RazorpayX API                 │
│  5. Handle Webhooks: processed / failed / reversed         │
└─────────────────────────────────────────────────────────────┘
```

### Payout Calculation
```typescript
interface PayoutCalculation {
  vendor_id: string
  period_start: Date
  period_end: Date
  
  // Revenue
  gross_revenue: number                    // Sum of delivered order items
  
  // Deductions
  platform_commission: number              // gross_revenue * commission_rate
  shipping_charges: number                 // Platform-paid shipping
  payment_gateway_fees: number             // Pro-rated Stripe/Razorpay fees
  refunds: number                          // Customer refunds in period
  chargebacks: number                      // Dispute losses
  
  // Net before tax
  net_payable: number
  
  // Tax
  tds_amount: number                       // 10% on (commission + fees)
  tds_section: '194J'                      // Professional/Technical services
  
  // Final
  final_payout: number                     // net_payable - tds_amount
  form16a_generated: boolean
}
```

### RazorpayX Integration
```typescript
// 1. Create Contact (One-time per vendor)
const contact = await razorpayX.contacts.create({
  name: vendor.company_name,
  email: vendor.email,
  contact: vendor.phone,
  type: 'vendor',
  reference_id: vendor.id,
  notes: { gstin: vendor.gstin, pan: vendor.pan }
})

// 2. Create Fund Account (Bank Account)
const fundAccount = await razorpayX.fundAccounts.create({
  contact_id: contact.id,
  account_type: 'bank_account',
  bank_account: {
    name: vendor.bank_account_holder_name,
    ifsc: vendor.bank_ifsc,
    account_number: vendor.bank_account_number,
    account_type: vendor.bank_account_type // current/savings
  }
})

// 3. Validate (Penny Drop)
const validation = await razorpayX.fundAccounts.validate(fundAccount.id)
if (validation.status !== 'success') throw new Error('Bank validation failed')

// 4. Initiate Payout (Bulk)
const payout = await razorpayX.payouts.create({
  account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER,
  fund_account_id: fundAccount.id,
  amount: Math.round(final_payout * 100), // Paise
  currency: 'INR',
  mode: 'IMPS', // or NEFT/RTGS/UPI
  purpose: 'vendor_payout',
  queue_if_low_balance: true,
  reference_id: `payout_${vendor.id}_${period}`,
  narration: `Indikart Payout ${period} - TDS: ₹${tds_amount}`
})
```

### Payout Webhooks
| Event | Action |
|-------|--------|
| `payout.processed` | Update VendorPayout.status = 'paid', store UTR, send notification |
| `payout.failed` | Retry logic (3x), then alert admin + vendor |
| `payout.reversed` | Mark failed, funds returned to platform account |

### TDS & Form 16A
```typescript
// Quarterly Form 16A Generation (July, Oct, Jan, Apr)
async function generateForm16A(vendor: Vendor, quarter: Quarter) {
  const payouts = await getPayoutsInQuarter(vendor.id, quarter)
  
  const totalCommission = payouts.sum(p => p.platform_commission)
  const totalFees = payouts.sum(p => p.payment_gateway_fees)
  const tdsBase = totalCommission + totalFees
  const tdsDeducted = tdsBase * 0.10
  
  const form16a = {
    vendor_pan: vendor.pan,
    vendor_name: vendor.company_name,
    deductor_pan: PLATFORM_PAN,
    deductor_name: PLATFORM_NAME,
    tan: PLATFORM_TAN,
    quarter,
    financial_year: getFinancialYear(quarter),
    tds_amount: tdsDeducted,
    challan_details: payouts.map(p => ({
      challan_serial: p.challan_serial,
      challan_date: p.challan_date,
      amount: p.tds_amount
    })),
    certificate_number: generateCertificateNumber(vendor.id, quarter)
  }
  
  // Generate PDF (TRACES format) → Email to vendor → Store in dashboard
}
```

---

## Payment Collection Model (Medusa)

```typescript
interface PaymentCollection {
  id: string
  order_id: string
  amount: number                    // Minor units (paise/cents)
  currency_code: string             // USD, INR, EUR, etc.
  status: 'pending' | 'authorized' | 'partially_captured' | 'captured' | 'canceled' | 'refunded'
  payment_sessions: PaymentSession[]
  payments: Payment[]
  refunds: Refund[]
}

interface PaymentSession {
  id: string
  payment_collection_id: string
  provider_id: 'stripe' | 'razorpay' | 'razorpay_cod'
  status: 'pending' | 'authorized' | 'captured' | 'canceled' | 'error'
  amount: number
  currency_code: string
  data: Record<string, any>         // { payment_intent_id, order_id, client_secret }
  initiated_at: Date
  updated_at: Date
}

interface Payment {
  id: string
  payment_collection_id: string
  payment_session_id: string
  amount: number
  currency_code: string
  status: 'pending' | 'captured' | 'canceled' | 'refunded' | 'partially_refunded'
  amount_refunded: number
  data: Record<string, any>         // { razorpay_payment_id, stripe_charge_id, ... }
  captured_at?: Date
  refunded_at?: Date
}
```

---

## Refund Flow

### Buyer-Initiated Refund
```
Buyer Requests Return
       │
       ▼
Admin/Vendor Approves
       │
       ▼
Return Received + Inspected
       │
       ▼
Medusa: Create Refund (amount, reason)
       │
       ├──▶ Stripe: Refund PaymentIntent (auto if captured < 90 days)
       │
       └──▶ Razorpay: Refund Payment (auto)
       │
       ▼
Vendor Payout Adjusted (Next run: commission clawback)
       │
       ▼
Buyer Notified (Email/SMS)
```

### Refund Timelines
| Payment Method | Refund Initiation | Buyer Receives |
|----------------|-------------------|----------------|
| **Stripe (Cards)** | Instant | 5-10 business days |
| **Stripe (SEPA/iDEAL)** | Instant | 3-5 business days |
| **Razorpay (UPI)** | Instant | Instant - 1 hour |
| **Razorpay (Cards)** | Instant | 5-7 business days |
| **Razorpay (NetBanking)** | Instant | 3-5 business days |
| **Razorpay (Wallets)** | Instant | Instant |
| **COD** | On return receipt | 1-2 business days (UPI/Bank) |

---

## Reconciliation & Accounting

Implementation note: the in-app reconciliation is `GET /admin/reconciliation` (rendered on admin `/reports`). It cross-checks payment records, refunds, payout ledgers and clawback adjustments, and lists pending adjustments and unmatched processed webhooks. External provider settlement/payout statement imports and automatic resolution remain future work.

### Daily Reconciliation (Automated)
```typescript
// Runs 2 AM daily
async function dailyReconciliation() {
  const date = yesterday()
  
  // 1. Stripe Payouts
  const stripePayouts = await stripe.payouts.list({ 
    arrival_date: dateToUnix(date) 
  })
  await matchStripePayoutsToOrders(stripePayouts)
  
  // 2. Razorpay Settlements
  const rzSettlements = await razorpay.settlements.fetch({ 
    from: date, to: date 
  })
  await matchRazorpaySettlementsToOrders(rzSettlements)
  
  // 3. RazorpayX Payouts
  const rzxPayouts = await razorpayX.payouts.list({ 
    from: date, to: date 
  })
  await matchVendorPayouts(rzxPayouts)
  
  // 4. Generate Reconciliation Report
  const report = generateReconciliationReport(date)
  await emailToFinance(report)
  await uploadToS3(report)
}
```

### Monthly Financial Pack (For CA)
| Report | Format | Contents |
|--------|--------|----------|
| **Stripe Settlement Report** | CSV | All payouts, fees, refunds, chargebacks |
| **Razorpay Settlement Report** | CSV | All settlements, fees, refunds |
| **Vendor Payout Register** | Excel | Vendor-wise: Gross, Commission, TDS, Net, UTR |
| **GST Sales Register** | Excel | B2B, B2C, Export invoices with GSTIN, HSN, Tax |
| **TCS Collected (1%)** | Excel | Marketplace transactions > ₹2.5L |
| **TDS Deducted (194J)** | Excel | Vendor-wise, Challan-wise |
| **Export Invoices Register** | Excel | All export invoices with SB numbers, BRC/FIRC status |

---

## Security & Compliance

### PCI DSS
- **SAQ A** compliance (Stripe Elements / Razorpay Checkout)
- **No card data** touches our servers
- **Tokenization** handled by providers

### Data Encryption
| Data | At Rest | In Transit |
|------|---------|------------|
| Payment tokens | AES-256 (Managed DB) | TLS 1.3 |
| Bank account details | Field-level encryption (pgcrypto) | TLS 1.3 |
| Webhook signatures | HMAC-SHA256 verification | — |

### Fraud Prevention
| Layer | Implementation |
|-------|----------------|
| **Stripe Radar** | ML-based rules, 3DS enforcement, velocity checks |
| **Razorpay Risk** | Device fingerprint, velocity, negative lists |
| **Custom Rules** | High-value first order → Manual review; Mismatch billing/shipping → Flag |
| **Chargeback Management** | Auto-submit evidence (tracking, delivery proof, communication) |

---

## Testing Checklist

### Stripe Test Mode
- [ ] Cards: Success, Decline (generic, insufficient, expired, 3DS required)
- [ ] Apple Pay / Google Pay (simulator)
- [ ] SEPA / iDEAL / Bancontact (test credentials)
- [ ] Refunds: Full, Partial, After 90 days
- [ ] Disputes: Won, Lost
- [ ] Webhooks: All events received, idempotent
- [ ] Multi-currency: USD, EUR, GBP, AED, AUD, CAD, SGD

### Razorpay Test Mode
- [ ] UPI: Success, Failure, Timeout
- [ ] Cards: Success, 3DS, Failure
- [ ] NetBanking: Success, Failure
- [ ] Wallets: Success, Failure
- [ ] EMI: Success, Failure
- [ ] COD: Order.paid webhook, Reconciliation
- [ ] Refunds: Full, Partial, Instant (UPI), Standard (Cards)
- [ ] Webhooks: All events, Signature verification

### RazorpayX Test Mode
- [ ] Contact Creation
- [ ] Fund Account Creation + Penny Drop
- [ ] Payout: IMPS, NEFT, UPI
- [ ] Failed Payout Retry
- [ ] Form 16A Generation (Quarterly)

### Integration Tests
- [ ] Cart → Checkout → Payment → Order Confirmed (Global + India)
- [ ] Multi-vendor Cart → Split Payments → Vendor Payouts
- [ ] Refund → Vendor Commission Clawback
- [ ] COD Order → Delivery → Remittance → Reconciliation
- [ ] Currency Switch → Correct Gateway Selected
- [ ] Failed Payment → Inventory Released → Buyer Notified