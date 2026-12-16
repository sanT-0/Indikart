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
rfq: submitted → in_review → quoted → negotiating → accepted | rejected | expired | converted
quotation: draft → sent → revised → accepted | rejected | expired
```

- RFQ captures: buyer (guest email or account), items (product/variant, qty, unit), destination country + postcode, packaging/product requirements, preferred delivery date, notes, attachments (private storage).
- Routing: vendor-owned products → vendor; admin/ops can also handle any RFQ. Admin decides marketplace vs merchant-exporter context later at model assignment.
- Quotations: one or more per RFQ, each with validity date, delivery estimate, unit prices, currency, incoterms/terms, shipping estimate, notes; revisions preserved (new version, old rows kept).
- Buyer accepts → server validates quote still valid → converts into an order with terms frozen (prices, currency, quantities, incoterms, validity) → same downstream model assignment.
- Audit rows for send/revise/accept/reject.

### 4.4 Business models

`order.business_model`: `unassigned | marketplace | merchant_exporter`.
Set/confirmed by admin (or ops if granted) before the order leaves the model-assignment stage; locked after approval. Changing a locked model requires reason, actor, timestamp, audit row and re-validation of financial/compliance responsibilities.

**Marketplace / facilitator**
- Order seller = vendor(s). Vendor notified, accepts, fulfils, reports shipment.
- Commission computed per vendor line (existing commission rate logic) + TDS/settlement rules → `payout_ledger` / `vendor_payout`.
- Customer invoice uses vendor/Indikartz marketplace terms (seller details as configured).
- Refund reverses commission/payable.

**Merchant exporter**
- Order seller = Indikartz. Indikartz buys from a supplier (existing vendor or external supplier record): `supplier_purchase_order` + items (cost, qty, currency, terms) → supplier confirms → supplier invoice/upload → goods receipt/QC optional → purchase cost recorded.
- Indikartz invoices international customer with Indikartz GSTIN/IEC seller details; export docs generated from validated order data (existing PDF engine extended).
- Ledger: revenue (order total), supplier cost, freight, handling, other expenses, refunds → gross margin. Separate tables/module (`profit` or fields on new `merchant_order_finance`) — never reuse commission ledger.

### 4.5 Shipping

- Shipping responsibility: `vendor_managed | indikartz_managed | combined` recorded per order/vendor shipment.
- Shipment records (`shipment` module tables already exist; extend): multiple shipments per order (replace single-row-per-order-vendor assumption with a shipment table keyed by order + optional vendor + sequence), items per shipment, provider, tracking number, tracking events, status: `pending → dispatched → in_transit → delivered / exception / lost / damaged`.
- Shipping config: destination country, vendor/product restrictions, weight/dimension rules, business-model rules; estimated delivery days. Never mark exportable based on vendor preference alone — eligibility requires product compliance + admin-verified country availability.
- Provider adapter interface (`getRates`, `createLabel`, `track`, `webhook`) with fake/manual driver default; Shiprocket/ClickPost when credentials exist.

### 4.6 Countries, currencies, tax/duty display

- `countries` table: ISO code, name, active, currency, postcode validation regex (optional), dial code, default shipping days, tax/duty display notes; admin CRUD.
- `currencies` table: code, symbol, exchange rate to INR, source, updated_at, active; admin can edit rate or run sync job.
- Initial markets: GB, US, CA, AE, AU. India remains active for domestic (owner decision).
- Display split: product price, shipping, handling, taxes (GST for India), estimated import duty (export destinations, clearly marked estimate), platform fees. Never present duties/taxes as guaranteed.
- Order stores currency, exchange rate used, and fee breakdown.

### 4.7 Notifications

`Mailer` interface (Resend driver; dev driver logs). Templates in one place with variables. Events: registration, vendor application/approval/rejection, product approval, new RFQ, quotation sent/revised, accepted, payment confirmed, order confirmation, vendor order notification, supplier PO, dispatch, tracking, delivery, refund, cancellation. Private docs sent as secure links (signed, expiring), not public `/static` URLs.

### 4.8 Payments

- Providers as adapters behind Medusa payment provider interface or a `payment` module: Stripe (international cards), Razorpay (India), COD (India), existing manual provider (dev only).
- Webhooks authoritative; verify signatures; idempotent processing by event id; retries/reconciliation list.
- Payment record per order: buyer, seller, business model, provider, reference, currency, gross, fees, refunds, status, settlement responsibility.
- Refund records + approval flow (finance/admin), with audit.
- Settlement responsibility is documented per model; payout execution to vendors/settlement remains ledger + manual mark-paid until RazorpayX is wired.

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
- PDP: shows retail/wholesale/tier table as applicable; MOQ; destination availability message; RFQ button when required or requested; shipping estimator from backend (replace static component).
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
