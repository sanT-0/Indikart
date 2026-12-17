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
- `GET /store/order-status/:id?email=` — public lookup by order id + checkout email; items, totals, shipments with events and exceptions.

### Private documents (public, signed links — no session or publishable key)
- `GET /private-documents/:scope/:id` — scopes: `kyc-document`, `product-document`, `po-document`, `rfq-attachment`. HMAC-SHA256 token (scope, id, exp, sig), 7-day TTL cap, `no-store` + `x-content-type-options: nosniff`. Tampered/expired → 404.

### Reviews (Phase 8)
- `POST /store/reviews` (customer auth) — `{ order_id, product_id, order_line_item_id?, rating(1-5), title?, body }`. Gates: order belongs to buyer, ≥1 delivered shipment, product in order, one review per customer+order+product. Creates `pending` review.

### Notifications centre (Phase 8)
- `GET /store/account/notifications` (customer auth) — the buyer's `notification_outbox` rows, newest first.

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

## Admin routes (`authenticate("user")` + role guards)

Role areas: `admin` (everything), `ops` (not payouts), `finance` (payouts/reports), `support` (read orders/buyers/vendors). Custom routes audit every mutation.

### Dashboard / orders / payouts
- `GET /admin/dashboard`, `GET /admin/orders`, `GET /admin/orders/:id` (finance, FX, shipments, export operation, exceptions), `GET /admin/orders/:id/documents?kind=auto|gst|commercial|packing` (PDF).
- `POST /admin/payouts/run`, `GET/POST /admin/payouts`, `POST /admin/payouts/:id`.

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
- `POST /admin/orders/:id/refunds/:id/process` — `{ provider?, provider_refund_ref? }`; provider refund driver when no explicit entry.

### Payments (Phase 7)
- `GET /admin/payments` — payment records + order-total reconciliation + recent webhook ledger (admin/finance).
- `POST /admin/payments/:id/retry` — re-issue provider intent (manual re-captures; Stripe/Razorpay stubs 400 until keys exist).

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
- `POST /webhooks/payments/stripe` — `Stripe-Signature` header, `STRIPE_WEBHOOK_SECRET`.
- `POST /webhooks/payments/razorpay` — `X-Razorpay-Signature` header, `RAZORPAY_WEBHOOK_SECRET`.
- Idempotent via `payment_webhook_event.event_id`; failed events stay reprocessable. Events: `payment.captured`, `payment.failed`, `refund.processed` → order status history + buyer emails.

## Providers

Shipment: `manual` (default, deterministic mocks), `shiprocket`/`clickpost` (stubs → `ProviderNotConfiguredError` until credentials).
Payment: `manual`, `cod`, `stripe`, `razorpay` (stubs until keys).
Charging: INR always; display currency preserved (`resolveChargeCurrency`).

## Email

Outbox table `notification_outbox` (queued → sent/failed). Dev mailer logs; `RESEND_API_KEY` activates Resend (`EMAIL_FROM`, `EMAIL_SENDER_DOMAIN`). Templates: registration, order confirmed/dispatched/delivered/refund, payment confirmed/failed, vendor KYC verified/rejected, product approved, RFQ families, supplier PO families.
