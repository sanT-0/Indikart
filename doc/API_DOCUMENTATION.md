# Indikartz — API Reference

Custom Medusa 2.23.2 routes (backend port 9000 in dev). All bodies are JSON
unless noted. Money is integer minor units (paise). Medusa's built-in routes
(`/store/catalog`, `/store/products`, `/admin/products`, `/admin/orders`, auth,
etc.) are unchanged and documented by Medusa itself.

## Authentication

| Actor | Login endpoint | Session cookie | Guarded by |
|-------|---------------|----------------|------------|
| Admin/ops/finance/support user | `POST /auth/user/emailpass` | `indikart_admin_token` | `authenticate("user")` |
| Customer buyer | `POST /auth/customer/emailpass` | `indikartz_buyer_token` | `authenticate("customer")` |
| Vendor | `POST /auth/vendor/emailpass` | `indikart_vendor_token` | `authenticate("vendor")` |
| Supplier | `POST /auth/supplier/emailpass` | (session) | `authenticate("supplier")` |

Store routes under `/store/checkout` and `/store/rfqs` accept an optional
`x-publishable-api-key` header (guest checkout); `/store/account/*` requires the
buyer session. Rate-limited buckets: `/auth` 20/min, `/store/checkout` 60/min,
`/store/rfqs` 20/min, `/webhooks` 120/min (Redis fixed window, memory fallback).

## Store routes

### Catalog
- `GET /store/catalog?country=XX` — products + prices + tiers + destination availability for a sales channel.
- `GET /store/catalogue` — countries, currencies, shipping rules.

### Catalog compliance
- `GET /store/products/:id/export-compliance`
- `GET /store/products/:id/domestic-compliance`

### Checkout
- `POST /store/checkout/estimate` — `{ items, country_code, currency }` → landed estimate; `409` on blocked destinations.
- `POST /store/checkout/prepare` — reprices + snapshots cart metadata.

### Orders (buyer account)
- `GET /store/account/orders` — order history; Phase 8 adds `reviewable` flag + item ids.
- `GET /store/account/orders/:id` — finance/FX, line snapshots, status history, shipments.
- `GET /store/account/profile`, `POST /store/account/business`
- `GET/POST /store/rfqs`, `GET /store/account/rfqs` — RFQ list and submission.

### Order status (guest)
- `GET /store/order-status/:id?email=` — public lookup by order id + checkout email; items, totals, shipments with events and exceptions. Returns `order.payable: true` along with `order.payable_provider` (`stripe` or `razorpay`) while a prepaid checkout order has no captured/refunded payment and can resume payment from the order page.

### Private documents (public, signed links — no session or publishable key)
- `GET /private-documents/:scope/:id` — scopes: `kyc-document`, `product-document`, `po-document`, `rfq-attachment`. HMAC-SHA256 token (scope, id, exp, sig), 7-day TTL cap, `no-store` + `x-content-type-options: nosniff`. Tampered/expired → 404.

### Reviews (Phase 8)
- `POST /store/reviews` (customer auth) — `{ order_id, product_id, order_line_item_id?, rating(1-5), title?, body }`. Gates: order belongs to buyer, ≥1 delivered shipment, product in order, one review per customer+order+product. Creates `pending` review.

### Notifications centre (Phase 8)
- `GET /store/account/notifications` (customer auth) — the buyer's `notification_outbox` rows, newest first (default limit 200, max 500). Matches both `buyer` order/payment/refund/RFQ rows and legacy `customer` rows by customer id, plus rows carrying the buyer's email in any case.
- `GET /vendor/notifications` (vendor auth) — the vendor's `notification_outbox` rows matched by vendor id or login email (order acceptance requests, KYC review, product moderation, RFQs). Admin/vendor/supplier notification pages list these in their portals.
- Shared `listNotificationCentre` queries once per recipient type with `$or` on id/email and indexed `(recipient_type, recipient_id)` / `(recipient_type, recipient_email)` columns; outbox writes lowercase recipient emails.

### Tickets (Phase 8)
- `GET/POST /store/tickets` (customer auth) — list / create (`subject`, `body`, `order_id?`).
- `GET /store/tickets/:id` — ticket + message thread (ownership-gated).
- `POST /store/tickets/:id/reply` (customer auth) — `{ body }`; reopens answered tickets; closed → 409.

## Vendor routes (`authenticate("vendor")`)

### Profile
- `GET /vendor/me` — vendor profile, KYC status, line IDs, remaining quantities, shipments with items.

### Products
- `POST /vendor/products` — draft product + compliance rows + up to 10 private base64 `documents[]` (`file_key = private://product-document`).
- `GET /vendor/products/:id/documents/:docId` — owner-only download (bearer).

### Orders / shipments
- `POST /vendor/orders/:id/shipment` — `{ carrier, tracking_number, tracking_url?, status, shipment_id?, items?: [{order_line_item_id, quantity}], event? }`. Split shipments with remaining-quantity validation.
- `GET /vendor/me` — remaining quantities per line.

### KYC onboarding
- `POST /vendor/applications` — register.
- `POST /vendor/applications/business-details` — PAN/GSTIN/etc.
- `POST /vendor/applications/kyc` — `{ document_type, file_name, mime_type, content_base64 }` (base64 only; external `file_url` rejected). 4 valid docs → `compliance_check`.
- `POST /vendor/applications/kyc-upload-url` — upload contract/limits.
- `GET /vendor/applications/me` — application + docs with signed `download_url`.
- `GET /vendor/applications/me/documents/:docId` — bearer download.

### Tickets (Phase 8)
- `GET/POST /vendor/tickets` — list / create.
- `GET /vendor/tickets/:id` — detail + thread.
- `POST /vendor/tickets/:id/reply` — `{ body }`.

### Notifications (Phase 8)
- `GET /vendor/notifications` — vendor notifications centre (id + login-email match).

## Supplier routes (`authenticate("supplier")`)

- `GET /supplier/me` — supplier profile.
- `GET /supplier/purchase-orders`, `POST /supplier/purchase-orders/:id` — PO list + confirm/reject/ready/dispatch; status change queues an admin notification.
- `POST /supplier/purchase-orders/:id/documents` — upload PO document (base64).
- `GET /supplier/notifications` — supplier notifications centre matched by supplier id, supplier/account email and auth email.

## Admin routes (`authenticate("user")` + role guards)

Role areas: `admin` (everything), `ops` (not payouts), `finance` (payouts/reports), `support` (read orders/buyers/vendors). Custom routes audit every mutation.

### Dashboard / orders / payouts
- `GET /admin/dashboard`, `GET /admin/orders`, `GET /admin/orders/:id` (finance, FX, shipments, export operation, exceptions), `GET /admin/orders/:id/documents?kind=auto|gst|commercial|packing` (PDF).
- `POST /admin/payouts/run`, `GET/POST /admin/payouts`, `POST /admin/payouts/:id`. Payout runs apply open settlement adjustments (refund clawbacks) to the vendor's next payout and mark them applied.
- `GET /admin/reconciliation` — read-only finance reconciliation report (admin/finance). Checks captured payments vs order totals, processed refunds vs capture/order total and payment-record status, missing provider refund refs, payout ledger sums and lifecycle, tied/applied clawback adjustments, and unmatched processed webhook events; lists pending adjustments and unmatched webhooks. Rendered on admin `/reports`.

### Compliance (Phase 6 item 4)
- `GET/POST /admin/compliance` — actions: `verify_product`, `set_country` (`product_id`, `country_code`, `is_available`, `lead_days`, `restriction_reason`), `update_compliance` (hs_code, is_exportable, requires_license, …). All audited; `update_compliance` resets verification.
- `GET /admin/compliance/documents/:docId` — stream private doc.
- `GET /admin/vendor-applications` — applications + doc metadata (`has_content`, `signed_download_url`).
- `GET/POST /admin/vendor-applications/:id/documents/:docId` — stream + review (`verified`/`rejected`).
- `POST /admin/vendors/:id/kyc` — `vendor_id`, `status` (`verified`/`rejected`), `reason`; audited.

### Shipping / export ops
- `GET/POST /admin/shipping-rules` — per-country fees (paise), duty/tax %, days, blocked reason.
- `POST /admin/shipping/provider-test` (Phase 7) — rates → label → tracking for a provider driver.
- `GET/POST /admin/export-ops`, `POST /admin/export-ops/:orderId` — `checklist`, `details`, `status`, `exception-open`, `exception-resolve`.

### Supplier POs
- `POST /admin/purchase-orders/:id` — status transitions (`send`, `confirm`, `reject`, `ready`, `dispatch`, `cancel`).
- `POST /admin/orders/:id/goods-receipts` — record goods receipt; syncs supplier cost; recomputes merchant margin.

### Business models / expenses / refunds
- `POST /admin/orders/:id/model` — assign/lock business model (reason required when locked).
- `POST /admin/orders/:id/expenses` — manual expense; `POST /admin/orders/:id/refunds` — request/approve/reject/process.
- `POST /admin/orders/:id/refunds/:id/process` — `{ provider?, provider_refund_ref? }`; provider refund driver when no explicit entry. Selects a captured/partially_refunded payment record (prefers any captured record; manual fallback only when no non-manual pending/failed record exists, otherwise 409). Stripe/Razorpay `pending` outcome leaves the refund `processing` without settling ledgers or emailing; `failed` marks the refund `failed`; only `processed`/provider-confirmed settles ledger/adjustments, syncs the payment record to `partially_refunded`/`refunded`, and queues `order.refund_processed`. Refunds on ledger rows already in a payout create a negative `settlement_adjustment` applied on the vendor's next payout run.

### Payments (Phase 7)
- `GET /admin/payments` — payment records + order-total reconciliation + recent webhook ledger (admin/finance).
- `GET /admin/reconciliation` — cross-ledger finance reconciliation (see Dashboard / orders / payouts).
- `POST /admin/payments/:id/retry` — re-issue provider intent (manual re-captures; Stripe/Razorpay create a fresh provider intent when their keys are configured, otherwise 400).
- `GET /admin/settings/integrations` — secret-free integration status: payment providers + webhook paths/secret-configured flags, shipping carriers, email driver/support address, and Meilisearch/R2/Sentry status (admin only). The R2 block reports the live file provider (`s3` or `local`), whether it is configured, the names of any missing `R2_*` variables, and the public file base URL.

### Notifications (Phase 7)
- `GET/POST /admin/notifications` — outbox list/counts + manual dispatch sweep (admin/ops).
- `POST /admin/notifications/:id/retry` — retry one failed/queued row.

### Reviews (Phase 8)
- `GET /admin/reviews?status=` — moderation queue with counts.
- `POST /admin/reviews/:id/moderate` — `{ status: published|rejected, note? }`; audited.

### Tickets (Phase 8)
- `GET /admin/tickets?status=&requester_type=` — queue (admin/ops/support).
- `GET /admin/tickets/:id` — detail + thread.
- `POST /admin/tickets/:id/reply` — `{ body }` → answered + assignee; audited.
- `POST /admin/tickets/:id/status` — `{ status: open|closed }`; audited.

## Webhooks (public, signature-verified)
- `POST /webhooks/payments/stripe` — `Stripe-Signature` header over raw body, `STRIPE_WEBHOOK_SECRET`; accepts any matching `v1` during secret rotation and rejects timestamps older/newer than 5 minutes.
- `POST /webhooks/payments/razorpay` — `X-Razorpay-Signature` header over raw body, `RAZORPAY_WEBHOOK_SECRET`; event id comes from `X-Razorpay-EVENT-ID` when present. Payment events match the stored Razorpay order id and capture updates `payment_record.provider_reference` to the Razorpay payment id so refunds target `pay_*`.
- Idempotent via a unique `(provider, event_id)` claim row inserted before side effects; an in-flight duplicate is acknowledged 200, and a failed processing row is atomically reclaimable on provider retry. Events: `payment.captured`, `payment.failed`, `refund.pending`, `refund.failed`, `refund.processed` → order status history + buyer emails. Stripe captures from `payment_intent.succeeded`, failures from `payment_intent.payment_failed`, refunds from `charge.refund.updated` / `refund.updated` (status mapped to pending/failed/processed; refund id matches `order_refund.provider_refund_ref`; `payment_intent` matches the payment record). Processed refunds sum all local processed refunds for the order (or the event amount for external refunds) before setting the payment to `partially_refunded` or cumulative `refunded` (never downgrading `refunded`).

### Store checkout
- `POST /store/checkout/stripe` — `{ order_id, email }` (caller must match order email or signed-in customer); serialized per order with an advisory lock, refuses with 409 if any provider's payment is already captured/partially_refunded/refunded, never mutates a non-Stripe payment row, reuses an open matching Stripe PaymentIntent (`requires_payment`), otherwise creates one with an idempotency key and a new `provider: stripe` payment record (`source: checkout_stripe`, INR client secret), cleaning up the order-placed manual placeholder. Returns `{ payment_record_id, payment_intent_id, client_secret, amount, currency_code, status }`. Requires `STRIPE_API_KEY`; rate-limited with `/store/checkout`.
- `POST /store/checkout/razorpay` — `{ order_id, email }` (same order ownership rule, advisory lock, terminal-payment 409 and open-intent resume as Stripe). Creates a Razorpay Order via the REST Orders API (`POST /v1/orders`, INR paise, notes carry `order_id`/`display_id`/`payment_record_id`), stores a `provider: razorpay` payment record keyed by the Razorpay order id (`source: checkout_razorpay`, raw payload keeps the public key id), drops the manual placeholder, and returns `{ payment_record_id, razorpay_order_id, razorpay_key_id, amount, currency_code, status }`. Requires `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`; rate-limited with `/store/checkout`.
- `POST /store/checkout/razorpay/verify` — `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }`. Verifies the Checkout handler HMAC-SHA256 (`"<order_id>|<payment_id>"` with `RAZORPAY_KEY_SECRET`), then marks the matching Razorpay payment record `captured`, stores the payment id as `provider_reference` (refunds target it), records `payment_captured`, queues `payment.confirmed` and calls `notifyOrderPaid`. Idempotent with the webhook: whichever settles first, the other is a no-op (advisory lock + status check).
- Storefront proxies `POST /api/checkout/razorpay` and `POST /api/checkout/razorpay/verify` forward the buyer token/cookie and return the same JSON. When `NEXT_PUBLIC_RAZORPAY_KEY_ID` is set the checkout page offers the Razorpay option; picking it marks cart metadata `payment_method: razorpay`, places the order, starts the Razorpay order and opens Checkout.js (`components/razorpay-payment-form.tsx`); the success handler posts the signature to the verify proxy before showing the confirmed screen. A start failure keeps the created order in a retry screen, and `/order/:id` resumes either provider from `order.payable_provider`.
- Storefront proxy `POST /api/checkout/stripe` forwards the buyer token/cookie and returns the same JSON. The checkout page shows a payment-method selector when `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` set; picking Stripe marks cart metadata `payment_method: stripe` (preserving the prepared `indikartz_checkout` snapshot), places the order, then mounts the Stripe Payment Element. `onPaid` fires only for `succeeded`; `processing` shows a pending-payment screen; a Stripe-start failure keeps the created order in a retry screen, and `/order/:id` renders a Pay-now resume action when the order is still `payable`. Stripe checkout orders defer `order.confirmed` and vendor notifications until capture (webhook or immediate capture calls `notifyOrderPaid`).

## Providers

Shipment: `manual` (default, deterministic mocks), `shiprocket`/`clickpost` (stubs → `ProviderNotConfiguredError` until credentials).
Payment: `manual`, `cod` (configured); `stripe` (configured when `STRIPE_API_KEY` is set — live test-mode card checkout, retry, refund and signed webhooks verified); `razorpay` (configured when both `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set — Orders/Refunds REST API, Checkout signature verify route and signed webhooks covered by mocked tests; live test-mode run pending owner keys). Webhook signature secrets: `STRIPE_WEBHOOK_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Storefront Stripe.js loads only when `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is set; Razorpay Checkout.js loads on demand and the option appears when `NEXT_PUBLIC_RAZORPAY_KEY_ID` is set.
Charging: INR always; display currency preserved (`resolveChargeCurrency`).

## Email

Outbox table `notification_outbox` (queued → sent/failed). Dev mailer logs; `RESEND_API_KEY` activates Resend (`EMAIL_FROM`, `EMAIL_SENDER_DOMAIN`). Templates: registration, order confirmed/dispatched/delivered/refund, payment confirmed/failed, vendor KYC verified/rejected, product approved, RFQ families, supplier PO families.
