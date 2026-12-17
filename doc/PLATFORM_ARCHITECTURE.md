# Indikartz — Platform Architecture

Date: 2026-12-15
Status: target design. Builds on the existing Medusa v2 + Next.js repo (see `PROJECT_AUDIT.md`).

---

## 1. Stack decision

Keep the working stack. Do **not** migrate to Vite + Cloudflare Workers/D1.

| Concern | Choice | Rationale |
|---|---|---|
| Commerce core | Medusa v2 (Postgres, workflows, carts, inventory, orders, payment/shipping provider interfaces) | Working; strong transactional primitives; supports custom modules |
| Database | Postgres 16 | Relational integrity, decimals/integers for money, transactions |
| Cache / queue | Redis 7 | Already wired for events, workflows, locking, cache |
| Search | Meilisearch | Already wired |
| Web apps | Next.js 16 App Router, React 19, TypeScript, Tailwind, `@indikart/ui` | Existing; SSR/SEO; one codebase pattern per audience |
| File storage | Medusa S3 file provider → Cloudflare R2 (prod); local provider in dev | Spec asks for R2; signed/private docs via app-level proxy |
| Payments | Stripe (international) + Razorpay (India) | Add as Medusa payment providers or dedicated module with webhook endpoint |
| Shipping | Shiprocket / ClickPost adapter behind `ShippingProvider` interface | Spec-compatible, no live credentials yet |
| Email | Resend behind `Mailer` interface with templates | Spec asks for Resend |
| Hosting | Cloudflare Workers via OpenNext + GitHub Actions (Next.js apps), Railway (Medusa), managed Postgres, R2 | Solo-friendly; no container ops |
| PDFs | `pdfkit` (existing) | Extend existing invoice engine |

Why not the spec's preferred Cloudflare stack: the existing codebase already implements ~40% of the spec on Medusa/Next/Postgres; Medusa cannot run on Workers/D1, and the spec explicitly says not to migrate unnecessarily. The Next.js frontends deploy to Cloudflare Workers via OpenNext; Medusa, Postgres, Redis and Meilisearch stay on their own hosting, with R2 for files.

---

## 2. Applications

| App | Port | Audience | Notes |
|---|---|---|---|
| `apps/storefront` | 3000 | Public + buyers (guest / individual / business) | Add `/account/*` area; keep i18n, cart, checkout |
| `apps/vendor` | 3100 | Vendors (marketplace sellers) | Extend with variants, pricing tiers, RFQs, shipping, reports |
| `apps/supplier` *(new)* | 3300 | Suppliers (merchant-exporter POs) | Minimal portal: profile, POs, confirm, invoice/upload, dispatch status |
| `apps/admin` | 3200 | Admin, ops, finance, support, export ops | Add B2B, RFQ desk, model assignment, supplier POs, margin/refunds, countries/categories/currencies, export ops |

All apps authenticate against the same Medusa backend:
- Buyers: Medusa customer actor (`customer`) — emailpass (+ optional Google later), session cookie scoped to storefront.
- Vendors: Medusa custom `vendor` actor (existing).
- Suppliers: new actor or `user.metadata.role = supplier`-style custom auth — prefer a dedicated `supplier` actor mirroring vendor, or supplier accounts in admin users with role `supplier` and strict row-level scoping. Decision: dedicated module + `supplier` actor via Medusa auth identity, same pattern as vendor.
- Staff: Medusa `user` actor + `user.metadata.role`.

---

## 3. Roles and permissions

Spec roles mapped onto the platform:

| Spec role | Implementation | Scope |
|---|---|---|
| Guest | No session | Public catalog; cart; checkout; order lookup by id+email |
| Individual buyer | Customer account, `buyer_type = individual` | Own profile/addresses/orders/invoices/RFQs/reviews/support |
| Business buyer | Customer account + verified `business_profile` | Adds company data, business addresses, wholesale tier pricing, RFQs, quote acceptance |
| Vendor | Vendor actor | Own profile/KYC, own products/variants/inventory/prices/tiers, own orders, shipments, RFQs/quotes for own products, own payouts/commission records |
| Supplier | Supplier actor | Own profile, only POs assigned to them, confirmations, documents, dispatch updates |
| Administrator | user role `admin` | Everything + user/permission management |
| Export operations staff | user role `ops` | Products, orders, export ops, documents, shipments, model assignment (if granted) — not payouts |
| Finance staff | user role `finance` | Payouts, commissions, supplier purchase costs, refunds, margin reports; cannot approve products |
| Customer support staff | user role `support` | Read orders/buyers/vendors; support tickets; cannot mutate finance/products |

Rules enforced server-side:
- Every custom route resolves actor + role through a shared helper (extend `packages/medusa/src/lib/admin.ts` and `admin-guard.ts`).
- Row-level ownership checks: vendor→own vendor_id, supplier→own supplier_id, buyer→own customer_id.
- Separation of duties where required: model change and refund approvals need a different actor than the creator (recorded in audit).
- New staff roles keep least-privilege default (unknown role → `support`).

---

## 4. Core domain flows

### 4.1 Pricing resolution (server-side only; trust boundary)

Input: `variant_id`, `quantity`, buyer context (`guest | individual | business`, country), product/vendor rules.
1. Check destination eligibility (`product_country_availability`, vendor shipping capability, business-model restrictions).
2. Check MOQ/max and stock.
3. Pick price: quantity tier > wholesale (verified business) > retail.
4. Decide path: direct checkout vs RFQ using product/vendor/admin rules (`rfq_required_above`, `rfq_only`, negotiable flag, stock). No global hard-coded threshold.
5. Return `{ unit_price, currency, tier_label, path, shipping_estimate, restrictions }` for display; recompute identically at order creation.
6. Persist price snapshot on order line (`unit_price`, `tier_id`, `pricing_rule_snapshot`) so later edits never change historical orders.

Money: integer minor units (paise) + ISO currency; never floats. Exchange rate snapshot stored on order (`base_currency`, `exchange_rate`, `rate_source`, `rate_captured_at`). Historical values never recalculated with today's rate.

### 4.2 Direct checkout

1. Buyer selects variant/quantity → server resolves price + checks eligibility.
2. Cart validates MOQ, stock, destination, quantity limits (server-side).
3. Shipping estimate from shipping adapter/config for destination + weight/dimensions + model.
4. Order is created only on payment confirmation (webhook authoritative) or manual-provider path in dev.
5. Order gets business model assigned by admin (or auto-assigned by deterministic rule if enabled later; default manual).
6. Fulfilment workflow branches by model.

### 4.3 RFQ and quotations

State machine:

```
rfq: submitted → in_review → quoted → negotiating → accepted | rejected | expired | converted | cancelled
quotation: submitted → accepted | rejected | superseded | expired | withdrawn
```

- Stored in the `rfq` module (`rfq`, `rfq_item`, `rfq_attachment`, `quotation`, `quotation_item`, `quotation_event`, `notification_outbox`). Revisions are new `quotation` rows with global `version = max(version)+1`; the same vendor's prior submitted quote is marked `superseded`.
- RFQ captures: buyer account or contact details, items (product/variant, qty, unit), destination country/city/postcode, shipping address, incoterms, notes, private attachments (DB-stored, authenticated proxies only).
- Routing: vendor-owned products → vendor; admin/ops can assign a vendor/operator, quote on behalf, override status or expire. Admin decides marketplace vs merchant-exporter context later at model assignment.
- Quotations freeze money in INR using `rfq.fx_rate_to_inr` and carry validity, delivery estimates, item prices, incoterms, shipping/handling/duty/tax, notes/terms. Outbox rows are queued for email events (delivery in Phase 7).
- Buyer accepts → server validates quote still submitted and unexpired → converts into an order with frozen terms (`metadata.indikartz_rfq`) and order snapshots → same downstream model assignment.
- Audit rows for assign, quote/revise, accept, reject, override, expiry.

### 4.4 Business models

Implemented in the `order_extension` module: `order_business_model` (1:1 per order, `marketplace | merchant_exporter`, `assigned | locked`) + `order_model_history` + audit rows (`order.model.assign/change/lock`). Admin routes: `GET/POST /admin/orders/:id/model`, `POST /admin/orders/:id/model/lock`; changing a locked model requires a reason, writes history + audit, and revalidates. The admin order detail page shows the model, history, per-model financials, POs, expenses, refunds and acceptances.

**Marketplace / facilitator**
- Vendor acceptance: `vendor_order_acceptance` (`pending → accepted | rejected` + reason) per order/vendor; vendors accept or reject in the vendor portal before shipping (`POST /vendor/orders/:id/acceptance`).
- Commission computed per vendor line on delivery in `POST /admin/payouts/run` → `payout_ledger` (commission = vendor rate, TDS 1% u/s 194-O, net) grouped into `vendor_payout`; ledger rows carry `business_model` + `currency_code`. Merchant-exporter orders are skipped.
- Invoice seller is the vendor when the order is single-vendor (name, address, GSTIN/PAN/IEC from the vendor record), else Indikartz as facilitator.
- Refunds: `order_refund`/`order_refund_item` request → approve → process. Processing scales active `payout_ledger` rows down (status `reversed` when fully refunded); rows already grouped into a payout keep their amounts and a negative `settlement_adjustment` clawback nets against the next settlement.

**Merchant exporter**
- Order seller = Indikartz on invoices (`sellerFromEnv`); Indikartz buys via `supplier_purchase_order` (`draft → sent → confirmed | rejected | cancelled`, `confirmed → ready → dispatched`, `dispatched → received` only via goods receipt). Suppliers confirm/reject/mark ready/dispatch and upload invoice/QC documents in the supplier portal; admins send, cancel and record goods receipts with QC notes.
- Goods receipt posts a `supplier_cost` `order_expense` (synced to PO totals) and recomputes `merchant_order_finance` (revenue − supplier cost − freight/handling/other − refunds → `gross_margin`, `margin_pct`). Marketplace commission is never applied to these orders.
- Manual expenses can be added per order (`POST /admin/orders/:id/expenses`); refunds reduce revenue in the margin recompute.

### 4.5 Shipping

- Shipping responsibility: `vendor_managed | indikartz_managed | combined` recorded per order/vendor shipment.
- Shipment records (`shipment` module tables already exist; extend): multiple shipments per order (replace single-row-per-order-vendor assumption with a shipment table keyed by order + optional vendor + sequence), items per shipment, provider, tracking number, tracking events, status: `pending → dispatched → in_transit → delivered / exception / lost / damaged`.
- Shipping config: destination country, vendor/product restrictions, weight/dimension rules, business-model rules; estimated delivery days. Never mark exportable based on vendor preference alone — eligibility requires product compliance + admin-verified country availability.
- Provider adapter interface (`getRates`, `createLabel`, `track`, `webhook`) with fake/manual driver default; Shiprocket/ClickPost when credentials exist.
- Implemented (multi-shipment slice, 2026-12-17): `vendor_shipment` header + `vendor_shipment_item` rows. Vendors create split shipments with per-line quantities via `POST /vendor/orders/:id/shipment` (remaining quantity enforced; omitting `items` keeps legacy whole-order upsert; `shipment_id` updates/delivers one shipment). `/vendor/me` exposes remaining quantities and all shipments with items; buyer tracking, admin order detail and vendor/storefront/admin pages show each shipment. Payout run settles a line only when delivered shipments cover its full quantity, deduped by line item, with whole-order fallback for legacy rows with no items.
- Implemented (responsibility + tracking events, 2026-12-17): `vendor_shipment.responsibility` (`vendor_managed | indikartz_managed | combined`, default vendor-managed) and append-only `vendor_shipment_event` (`status`, `location`, `note`, `source manual | provider_webhook`). Shipment create/status changes auto-record events; vendors can append manual updates via `POST /vendor/orders/:id/shipment` (`event`), and admins can set responsibility or append/deliver via `POST /admin/orders/:id/shipments/:shipmentId` (audited `order.shipment.update`). Buyer tracking, vendor `/orders`, and admin order detail show the timeline; admin order detail assigns responsibility and adds events.
- Implemented (shipping config admin + live PDP estimate, 2026-12-17): admin `/shipping` page + `/api/shipping` proxy edit per-country rules via audited `GET/POST /admin/shipping-rules` (RBAC `shipping` for admin/ops; allowed/blocked, paise fees, duty/tax %, clearable days, reason). Storefront `PdpShippingEstimator` calls the real `/store/checkout/estimate` endpoint through `/api/checkout/estimate` and shows live display-currency subtotal, shipping, handling, duty estimate, tax, landed total, days and blocked/MOQ messages.
- Implemented (export ops workspace + shipment exceptions, 2026-12-17): `export_operation` (one per order: stage `awaiting → docs_approved → dispatched → delivered`, checklist, shipping instructions, customs status, approval/dispatch/delivery stamps) and `shipment_exception` (optional shipment, kind `delayed | damaged | lost | customs_hold`, open/resolved with note + resolution). Audited admin/ops APIs `GET /admin/export-ops` and `POST /admin/export-ops/:orderId` enforce step-by-step transitions, complete checklist before approval, and no open exceptions before dispatch/delivery. Admin `/export-ops` queue (RBAC `export-ops`, `/api/export-ops` proxy) links to existing pdfkit documents; admin order detail, vendor `/orders`, and storefront tracking display exceptions.
- Implemented (provider adapters, 2026-12-17): `src/lib/shipment-providers.ts` driver registry — `manual` is the default configured driver returning deterministic mocks (weight-scaled paise rates, domestic vs export legs, service-level factors, mock label + 3-event tracking, all flagged `mock: true`); `shiprocket`/`clickpost` stubs throw `ProviderNotConfiguredError` until owner credentials exist. Audited `GET/POST /admin/shipping/provider-test` (admin/ops) runs a driver end to end; admin `/shipping` has a provider test form with result banners.
- Implemented (supplier/vendor dispatch feed, 2026-12-17): `updateSupplierPoStatus` (shared by supplier portal and admin PO routes) feeds an `in_transit` `vendor_shipment_event` (source `provider_webhook`, note `Supplier PO <number> dispatched`) onto every shipment for the order plus an `order_status_history` row (scope `shipment`) when a PO moves to `dispatched`; buyer tracking and admin order detail render it without UI changes. Vendor shipment create/status updates already feed the same timeline (responsibility + tracking events slice).

### 4.5.1 Compliance verification and document storage

- Compliance records: Country/product eligibility requires admin verification before checkout. `product_country_availability.verification_status` ('pending' | 'verified' | 'rejected') and `product_export_compliance.verified_by/verified_at` are set by admin via audited actions (`verify_product`, `set_country`, `update_compliance`). Checkout estimate gates on `verification_status = 'verified'`, returning pending/rejected messages when unverified. Legacy rows grandfathered as `verified` on migration.
- Private document storage: All compliance-sensitive docs (vendor KYC, product certificates, RFQ attachments, PO docs) stored inline in Postgres as `base64` (`content_base64` text column, max 5 MB, MIME allowlist PDF/JPEG/PNG/WebP). No external URLs in DB; older `/static` `vendor_kyc_document` rows rewritten to `private://vendor-kyc-document/<id>` scheme during migration.
- Signed links: `/private-documents/:scope/:id` routes serve documents via HMAC-SHA256 signed tokens (scope, id, exp, sig) with 7-day TTL cap, `no-store` cache control and `x-content-type-options: nosniff` security headers. Tokens generated by `packages/medusa/src/lib/private-docs.ts`; verified in `verifyPrivateDocToken` with timing-safe HMAC. Public access without session or publishable API key (store route behavior; auth middleware does not require PUBLISHABLE_KEY_HEADER).
- Vendor KYC upload: `POST /vendor/applications/kyc` accepts only `content_base64` (rejects arbitrary `file_url`, HTML documents, duplicates per document type). Validates MIME/type and size, stores to `vendor_kyc_document.content_base64`, updates application status on 4 valid docs (`kyc_upload` → `compliance_check`). Returns signed `download_url` via `GET /vendor/applications/me/documents/:docId` (vendor bearer) and admin list `/admin/vendor-applications` showing doc metadata + `has_content` + signed URL. Admin `GET /admin/vendor-applications/:id/documents/:docId` streams bytes; admin `POST` to the same endpoint marks `verified` or `rejected` (audited action).
- Vendor product docs: Vendor can attach multiple base64 private documents to a product via `POST /vendor/products` (`documents[]`) or per-product `POST /vendor/products/:id/documents` (one doc per call, 10-doc cap, ownership enforced via vendor-scoped product query), stored with `file_key = private://product-document`. `/vendor/me` returns each product's doc metadata. Admin `GET /admin/compliance/documents/:docId` and store `GET /store/private-documents/product-document/:id` serve via signed tokens; vendor `GET /vendor/products/:id/documents/:docId` allows owner-only download using bearer token. Vendor app `/products` page has a Compliance docs column (file → base64 → `/api/products/documents` proxy for upload and download).
- Admin RBAC: Compliant access is gated in `compliance` RBAC area (`admin`/`ops` roles), linked vendor KYC actions (`POST /admin/vendors/:id/kyc` audited, `GET /admin/vendor-applications` + `/admin/vendor-applications/:id/documents/:docId`). Admin app adds `/compliance` page (product/compliance reviews, country allow/block/add, private doc downloads) and `/vendors` page (vendor KYC verify/reject, application doc review). Vendor `POST /vendor/applications/me/documents/:docId` restricted to applicant only (other vendors get 404).

### 4.6 Countries, currencies, tax/duty display

- `countries` table: ISO code, name, active, currency, postcode validation regex (optional), dial code, default shipping days, tax/duty display notes; admin CRUD.
- `currencies` table: code, symbol, exchange rate to INR, source, updated_at, active; admin can edit rate or run sync job.
- Initial markets: GB, US, CA, AE, AU. India remains active for domestic (owner decision).
- Display split: product price, shipping, handling, taxes (GST for India), estimated import duty (export destinations, clearly marked estimate), platform fees. Never present duties/taxes as guaranteed.
- Order stores currency, exchange rate used, and fee breakdown.

### 4.7 Notifications

`Mailer` interface (Resend driver; dev driver logs). Templates in one place with variables. Events: registration, vendor application/approval/rejection, product approval, new RFQ, quotation sent/revised, accepted, payment confirmed, order confirmation, vendor order notification, supplier PO, dispatch, tracking, delivery, refund, cancellation. Private docs sent as secure links (signed, expiring), not public `/static` URLs.

Implemented (Phase 7, 2026-12-17): `src/lib/mailer.ts` — `LogMailer` dev default, `ResendMailer` (fetch API) activates with `RESEND_API_KEY`, optional `EMAIL_FROM`/`EMAIL_SENDER_DOMAIN`. `src/lib/email-templates.ts` — pure registry rendering branded HTML/text bodies per template family with escaped payload rows and a generic fallback so unknown templates stay sendable. `src/lib/notification-dispatcher.ts` drains `notification_outbox` (`queued → sent | failed` with error capture); `src/jobs/dispatch-notifications.ts` sweeps every 15 minutes; admin `/notifications` page (status filters + counts, dispatch-now, per-row retry) with RBAC `notifications` (admin/ops/support; mutations admin/ops). Event wiring: registration welcome (storefront register proxy → `POST /store/account/welcome` with the customer-actor token), order confirmed (order-placed subscriber), shipped/delivered (vendor shipment route, deduped per order+template), refund processed, payment confirmed/failed (webhook route), vendor KYC verified/rejected, product approved. RFQ/supplier/vendor-order templates already queued from Phases 4–6 flow through the same dispatcher.

### 4.8 Payments

- Providers as adapters behind Medusa payment provider interface or a `payment` module: Stripe (international cards), Razorpay (India), COD (India), existing manual provider (dev only).
- Webhooks authoritative; verify signatures; idempotent processing by event id; retries/reconciliation list.
- Payment record per order: buyer, seller, business model, provider, reference, currency, gross, fees, refunds, status, settlement responsibility.
- Refund records + approval flow (finance/admin), with audit.
- Settlement responsibility is documented per model; payout execution to vendors/settlement remains ledger + manual mark-paid until RazorpayX is wired.

Implemented (Phase 7, 2026-12-17): `src/lib/payment-providers.ts` (pure, unit-tested) — driver registry where `manual` (dev, immediate capture intent) and `cod` (pending until delivery) are configured and `stripe`/`razorpay` stubs throw `ProviderNotConfiguredError` until owner keys exist; real HMAC-SHA256 `verifyStripeSignature` (`t=`/`v1=` header, timing-safe) and `verifyRazorpaySignature`; `normalizeWebhookEvent` maps provider payloads to one shape (`payment.captured | payment.failed | refund.processed | ignored`); `resolveChargeCurrency` documents the charging decision (charge INR, preserve display currency). Tables (additive migrations): `payment_record` (order, provider, reference, amount+raw_amount, status, client_secret, failure_reason, raw_payload, captured_at) and `payment_webhook_event` (unique `event_id` idempotency ledger; statuses processed/duplicate/ignored/failed). `POST /webhooks/payments/:provider` — public route with `preserveRawBody` body parser: signature check → idempotency (processed/ignored events skip; **failed events stay reprocessable** so provider retries work) → captured/failed/refund handling with `order_status_history` rows and buyer emails; unmatched references are ledgered for reconciliation. The order-placed subscriber creates one `payment_record` per order payment via the `order_payment_collection` graph entity; manual/COD record as `pending` because this Medusa version authorizes but never captures online. Admin `GET /admin/payments` (records + order-total reconciliation + recent webhook ledger) and `POST /admin/payments/:id/retry` (manual re-captures; stubs 400 with the credentials message; non-failed 409); admin `/payments` page (RBAC `payments` admin/finance). Refund processing calls the provider refund driver when finance gives no explicit entry (manual refs `ref_manual_*`; unconfigured providers fall back with `provider_warning`); `refund.processed` webhooks confirm matching `order_refund` rows. Dev webhook secrets live in the backend `.env` (local testing only).

---

## 5. Module boundaries (backend)

Keep existing modules; add new ones:

| Module | Contents |
|---|---|
| existing `vendor` | + pricing tiers, product variants meta, supplier flag/role? (separate `supplier` module preferred) |
| existing `export-compliance` | + wire documents & compliance checks |
| existing `shipping` | wire zones/rates/shipments/tracking; add shipment items + events usage |
| existing `payout` | marketplace commission + vendor settlements |
| existing `product-extension` | units, MOQ/max, country availability, packaging/weight/dimensions metadata (or new `catalog-extension` module) |
| existing `admin_audit` | extend actions; keep append-only |
| new `catalog` or extend product-extension | dynamic categories, units, tiers, country availability |
| new `pricing` (service in `src/lib/pricing.ts` + tables) | tier resolution, RFQ decision rules |
| new `rfq` | rfq, rfq_items, quotations, quotation_items, attachments |
| new `supplier` | supplier profiles, supplier POs, PO items, confirmations, invoices, receipts |
| new `merchant-finance` | merchant order expenses, margin computation |
| new `notifications` (or lib) | mailer adapter, templates, outbox log |
| new `taxonomy` | countries, currencies, postcode rules |

Business logic lives in `packages/medusa/src/lib/*` and module services, not in Next components. All price/total/eligibility calculations occur server-side.

---

## 6. Storefront/buyer experience

- Header: country/currency selector (destination) + locale switcher + account menu.
- PDP: shows retail/wholesale/tier table as applicable; MOQ; destination availability message; RFQ button when required or requested; shipping estimator from backend (`PdpShippingEstimator` calls `POST /store/checkout/estimate` via `/api/checkout/estimate`).
- Cart/checkout: validates destination, MOQ, tier price, shipping estimate; guest checkout allowed; business buyers see negotiated/wholesale price where eligible; blocked destination shows explicit reason with no order/payment created.
- `/account`: overview, profile, addresses, business info (when business), orders, order detail + invoice download, RFQs, quotations, shipment tracking, reviews, support.
- Static pages: About, How it works, Export & shipping info, Contact, FAQ, Privacy, Terms, Returns/Refunds. Brand name Indikartz throughout.

---

## 7. Security posture (target)

- Auth: Medusa emailpass (hashed), HttpOnly/SameSite cookies, separate session cookies per app, short-lived tokens.
- Authorization: central guard helpers; ownership checks on all vendor/supplier/buyer routes; tests for cross-tenant access.
- Validation: schema validation on every write route; sanitised inputs; upload MIME/size validation; private files stored in R2/local private dir and served via signed, expiring app routes (never public `/static` for KYC/PO/legal docs — existing vendor KYC upload URLs should be reviewed and moved to private storage).
- Rate limiting: Redis-backed limiter on auth, RFQ, uploads, checkout.
- CSRF: same-site cookies + origin check for state-changing browser requests.
- Payments: webhook signature verification, idempotency.
- Audit log: moderation, pricing changes, model assignment/change, PO actions, refunds, payout changes, role changes.
- Backups: managed Postgres daily + PITR; documented restore drill.

---

## 8. Environments and config

- Dev: docker compose (Postgres 16, Redis 7, Meilisearch) + `npm run dev:all`.
- Staging/prod: Vercel apps ×4, Railway Medusa (web + worker mode), managed Postgres, R2 bucket, Resend, Stripe/Razorpay webhooks.
- Secrets only server-side; `NEXT_PUBLIC_*` limited to backend URL, publishable key, store URL, Stripe publishable/Razorpay key id if needed.
- Full env documentation in `docs/DEPLOYMENT_GUIDE.md` (to be created during phase 8; `.env.example` maintained per phase).

---

## 9. Non-goals / deferred

- Separate buyer web app (buyer area stays inside storefront).
- Marketplace search for suppliers (supplier portal is PO-focused).
- Automated customs filing / shipping-bill filing integration (tracked manually by export ops until provider available).
- Real-time chat; support tickets + email only.
- Rebuilding on Cloudflare Workers/D1.
