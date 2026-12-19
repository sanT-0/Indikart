# Indikartz — Implementation Roadmap

Date: 2026-12-15
Status: active plan. Each phase ships working, tested code before the next starts. No big-bang rewrite.

Decisions already taken:
- Brand: **Indikartz** user-facing; internal `@indikart/*` package names stay.
- Stack: Medusa v2 + Next.js 16 + Postgres + Redis + Meilisearch (no Vite/Vite-on-Workers migration; Next.js apps deploy to Cloudflare Workers via OpenNext, Medusa stays on Node/Railway); R2 for files, Resend for email, Stripe + Razorpay for payments, Shiprocket/ClickPost for shipping.
- India domestic stays alongside export.
- Additive migrations only; existing orders/vendors/products/payouts preserved.
- Identity before catalogue/pricing.

---

## Phase 0 — Audit and design docs

Status: ✅ completed 2026-12-15.

- [x] `docs/PROJECT_AUDIT.md`
- [x] `docs/PLATFORM_ARCHITECTURE.md`
- [x] `docs/DATABASE_DESIGN.md`
- [x] `docs/IMPLEMENTATION_ROADMAP.md`
- [ ] `docs/API_DOCUMENTATION.md`, `docs/EXPORT_WORKFLOWS.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/TESTING_REPORT.md` — created/updated as phases land.

---

## Phase 1 — Foundation: brand, identity, roles, supplier shell

Status: ✅ completed 2026-12-15.

Goal: buyers can register/sign in; business profiles exist; staff roles cover the spec; supplier actor exists.

Tasks:
1. **Indikartz branding pass**: user-visible strings, metadata, emails placeholder, PDF header/footer ("INDIKARTZ"), README/docs.
2. **Buyer auth** (storefront): Medusa customer emailpass register/login/logout; session cookie; `/account` shell.
3. **Buyer profile & addresses**: profile edit, address book (reuse Medusa customer addresses), preferred country/currency.
4. **Business profiles**: create/edit company data, submit for verification; admin verify/reject; buyer type on profile.
5. **Roles**: extend admin RBAC and guards for spec roles (`admin`, `ops` = export ops, `finance`, `support`); add supplier actor auth; tests for cross-tenant denial.
6. **Supplier module + app shell** (`apps/supplier` on 3300, `npm run dev:all` update): supplier profile, login, empty dashboard.
7. **Audit**: `admin_audit_log.actor_type`; brand-safe actions.

Acceptance:
- Individual can register, sign in, view `/account`, edit profile/address; no business fields forced.
- Business buyer can submit company profile; admin approves; buyer type becomes business.
- Guest checkout and existing vendor/admin flows still work.
- Supplier can sign in to supplier app; supplier user cannot see other suppliers or admin routes.
- `npm run typecheck`, tests, admin/storefront builds clean.

Blocked: none.

---

## Phase 2 — Catalogue and vendor pricing

Status: ✅ completed 2026-12-15.

Goal: admin-managed categories, units, countries, currencies; products carry B2B fields; vendors configure wholesale/tier pricing with approval/audit.

Tasks:
1. Modules/tables: `country`, `currency`, `unit_of_measure`, `category`, `product_category_link`, `product_extension`, `product_country_availability`, `product_document`, `price_rule`, `pricing_policy`, `vendor_pricing_policy`. Seed IN/GB/US/CA/AE/AU + currencies + units; backfill existing products/categories.
2. Admin: category CRUD/reorder, country/currency CRUD, unit CRUD, platform pricing policy, vendor pricing limits.
3. Vendor portal: product form additions (unit, MOQ/max, weight/dimensions, packaging, RFQ flags, country availability, private product documents), pricing editor (wholesale + tiers + validity), price change audit.
4. Admin product approval includes price/tier review; reject with reason; audit every price change.
5. Storefront PDP: shows unit, MOQ, tier table, availability by selected destination; sample fallback remains offline-only.

Acceptance:
- Adding a new country/currency/unit/category needs no code.
- Vendor sets tier price; admin approves; audit rows contain before/after.
- Product marked unavailable in a country is hidden/blocked for that destination.

Blocked: none.

---

## Phase 3 — Buyer commerce: pricing, countries, cart, checkout

Status: ✅ completed 2026-12-16.

- Backend: new `order_extension` module (`order_finance`, `order_line_extension`, `order_status_history`) + `country_shipping_rule` in `shipping`, with additive migrations and backfill for existing orders (Medusa v2 `order_summary` totals). `src/lib/order-pricing.ts` resolves tier > wholesale > retail server-side (business-only rules, validity windows, highest matching `min_qty`), validates destination/MOQ/max/stock/RFQ limits, and computes landed shipping + handling + duty + tax with display-currency FX conversion using `taxonomy_currency.rate_to_inr`.
- Store API: `POST /store/checkout/estimate` and `POST /store/checkout/prepare` (optional customer auth). Prepare reprices cart lines, ensures a per-destination flat shipping option whose INR price equals landed fees (manual provider), snapshots checkout context in cart metadata, and returns 409 on blocked destinations/products without creating orders/payments. `GET /store/account/orders` lists the signed-in buyer's orders; `order-status` returns the finance snapshot; admin gets `GET /admin/shipping-rules` (GET/POST audited) and `GET /admin/orders/:id` with finance/FX, line snapshots, history and shipments.
- Seed: INR region covers IN + GB/US/CA/AE/AU (single charge region); six country shipping rules seeded; guest/unavailable destinations only accepted when configured. Subscriber on `order.placed` writes finance/FX, per-line price/qty/HS/GST/origin and status history snapshots.
- Storefront: destination + currency selection used by cart and checkout (destination display currency via FX), live estimate breakdown with shipping/handling/duty/tax, blocked-destination UX disables checkout with the explicit reason, `/account/orders` with invoice PDF and reorder, PLP tier hints, guest checkout preserved.
- Acceptance verified via HTTP against the dev stack: A UK snack retail order (GBP display/INR charge, total ₹2,596.95, finance/FX/line/status snapshot + payment records), B US multi-line 2 snacks + 1 handicraft (retail lines, duty 5%, total ₹7,451.30, three line snapshots), G unavailable destination (`RU`) estimate/prepare blocked with reason and zero orders/payments created; tier/wholesale/retail precedence verified via temporary approved rules (cleaned up). `npm test` 21 pass, `npm run typecheck` clean.
- Blocked: live Stripe/Razorpay remain for later keys; dev uses manual provider. No commits made.

Tasks:
1. `pricing` service: resolve price (tier > wholesale > retail), validate MOQ/max/stock/destination, decide checkout vs RFQ.
2. Cart/checkout rewrite hooks: destination country + postal code, currency selection (charge currency via provider or display + INR charge policy decision), shipping estimate endpoint (manual/zone rules first; provider adapter later), handling/tax/duty estimate breakdown.
3. Country restriction block: explicit message, no order/payment created.
4. Write `order_finance`, `order_line_extension`, `order_status_history` snapshots on order creation; store exchange-rate snapshot.
5. Storefront: country/currency selector, tier-aware PDP/PLP, checkout summary, restricted-destination UX; guest checkout continues; buyer account order history + invoices + reorder.
6. Admin: buyer management (individual/business lists + verification), order detail with price snapshot.

Acceptance (Scenarios A, B, G):
- A: UK buyer buys 1 snack packet → UK availability honoured, retail price, shipping estimate, checkout succeeds (manual provider dev), order + payment records + finance snapshot created.
- B: US buyer buys 2 snacks + 1 handicraft → multi-line cart, per-line validation, totals correct, review before payment.
- G: product unavailable in destination → checkout blocked with clear reason; no order/payment.

Blocked: live Stripe/Razorpay until keys are provided; dev uses manual provider.

---

## Phase 4 — RFQ and quotations

Status: ✅ completed 2026-12-17.

- New `rfq` module (`rfq`, `rfq_item`, `rfq_attachment`, `quotation`, `quotation_item`, `quotation_event`, `notification_outbox`) with additive migration; numbering `RFQ-YYYY-NNNN`; private attachments stored inline base64 (max 3 files, 5 MB each, MIME allowlist) and served only through authenticated owner/vendor/admin proxies.
- State machine and rules in `src/lib/rfq-rules.ts` + `src/lib/rfq-service.ts`; quote revisions create new rows with global `version` and supersede the vendor's prior submitted quote; money is frozen from `rfq.fx_rate_to_inr`; acceptance runs `createOrderWorkflow` + `captureOrderSnapshots` with landed fees and frozen terms in `metadata.indikartz_rfq`; hourly `expire-quotations` job expires overdue quotes/RFQs.
- Storefront `/account/rfqs`, `/account/rfqs/new`, `/account/rfqs/[id]` with PDP/cart/checkout RFQ entry points and accept/reject actions; vendor `/rfqs` inbox + quote/revision form; admin `/rfqs` desk with assignment, quote on behalf, status override and expiry sweep (`rfqs` RBAC area; finance/support read-only). Notification hooks write `notification_outbox` rows only.
- Acceptance verified live: Scenario C — UAE business buyer qty 100 gets approved business tier (₹850/packet) and prepare succeeds (200); qty 5,000 is routed to RFQ and prepare returns 409. Scenario D — Australian RFQ `RFQ-2026-0001` submitted, vendor v1 quoted then v2 revised (v1 superseded), buyer accepted v2, converted to order #10 with frozen quote terms and snapshots; vendor/admin/storefront RFQ routes render with live sessions. Also verified admin assignment, quote on behalf, buyer rejection and status override on `RFQ-2026-0002` (cancelled).
- Seed adds idempotent Phase 4 demo config: `kashmiri-saffron` unit `packet`, `rfq_required_above=1000`, approved business tier min qty 100 at ₹850, demo business profile verified.
- Tests: 19 pass (`rfq-rules.test.ts` adds 3); `npm run typecheck` clean across all workspaces. Local DB keeps `RFQ-2026-0001` + order #10 and cancelled `RFQ-2026-0002` as demo evidence.
- Blocked: email delivery moved to Phase 7; real payment/shipping/file providers remain key-dependent as before.

Goal: full RFQ → quote → negotiate → accept → order flow.

Tasks:
1. Tables: `rfq`, `rfq_item`, `rfq_attachment`, `quotation`, `quotation_item`, `quotation_event`; numbering; private attachment storage.
2. Storefront/buyer account: RFQ form from PDP/cart ("Request quotation"), RFQ list/detail, quote versions, accept/reject, convert-to-order.
3. Vendor portal: RFQ inbox (own products), create/revise quotation with validity, delivery estimate, incoterms, shipping estimate; audit.
4. Admin: RFQ desk (all RFQs, assignment to vendor/user, quote on behalf, expiry job, overrides); status history.
5. Automatic path selection from pricing service wired to UI (direct checkout vs RFQ).
6. Notification hooks (outbox rows; email delivery wired in Phase 7).

Acceptance (Scenarios C, D):
- C: UAE grocery shop requests 100 packets → business price or RFQ per configured rule; correct path starts.
- D: Australian distributor requests 5,000 packets → RFQ submitted, vendor/admin quotes, revision recorded, accepted quote converts to order with frozen terms.

Blocked: none (email delivery comes in Phase 7; outbox records still written).

---

## Phase 5 — Dual business models and supplier purchasing

Status: ✅ completed 2026-12-17.

- New tables/migrations: `order_business_model`, `order_model_history`, `order_expense`, `merchant_order_finance`, `order_refund`, `order_refund_item` (order_extension); `supplier_purchase_order`, `supplier_purchase_item`, `supplier_po_document`, `goods_receipt` (supplier); `vendor_order_acceptance` (vendor); `settlement_adjustment` + `business_model`/`currency_code`/`refund_id` on `payout_ledger` (payout). Existing orders backfill to `marketplace`.
- Rules live in `src/lib/business-models.ts` and `src/lib/purchase-orders.ts` (+ pure validators in `purchase-orders-rules.ts`): model change/lock with reason + history + audit; margin and marketplace split math; PO numbering `PO/YYYY-YY/NNNNNN`, item/document validation (5 MB, MIME allowlist), status machine; refund ratio/reduction/clawback.
- Admin: `GET/POST /admin/orders/:id/model`, `POST /admin/orders/:id/model/lock`, `POST /admin/orders/:id/expenses`, `POST /admin/orders/:id/purchase-orders`, `POST /admin/purchase-orders/:id` (status/send), `/receive` (goods receipt + supplier cost), `/documents`; `POST /admin/refunds` + `POST /admin/refunds/:id` (request → approve/reject → process), `GET /admin/reports` + admin `/reports` page (marketplace commission/TDS/payout report and merchant-exporter margin/PO report). Order detail page shows model/history, per-model financials, commission ledger + clawbacks, POs with receipts/documents, expenses and refunds.
- Marketplace: vendor acceptance (`/vendor/orders/:id/acceptance`, vendor portal accept/reject with reason); vendor portal hides merchant-exporter orders and blocks shipments until the vendor accepts; payout run skips merchant-exporter orders, annotates `business_model`/`currency_code`, scales sales for processed refunds; refunds reduce unsettled ledger rows or create negative settlement adjustments for rows already paid out. Invoice seller switches to the vendor for single-vendor marketplace orders.
- Merchant-exporter: supplier portal `/purchase-orders` (confirm/reject/ready/dispatch, document upload/download); goods receipt increments `received_qty`, posts/syncs `supplier_cost` expense and recomputes `merchant_order_finance`; Indikartz remains invoice seller; no marketplace commission.
- Verified live via HTTP: Scenario E — order #1 accepted by vendor1, shipped delivered, payout run produced commission ₹599.76 / TDS ₹49.98 / net ₹4,348.26, then a ₹2,500 refund created a −₹2,175 settlement clawback; over-refund rejected 409. Scenario F — order #10 switched marketplace → merchant_exporter (locked change without reason 400, with reason 200), supplier PO `PO/2026-27/000001` sent, supplier confirmed/uploaded invoice/marked ready/dispatched, partial (3,000) then final (2,000) goods receipts marked it `received`, supplier cost ₹2,501,000 and margin ₹1,348,425 (34.10%) after a ₹100,000 refund; invoice seller Indikartz. Admin/supplier/vendor pages render the new sections with live sessions.
- Tests: 30 backend tests pass (11 in `business-models.test.ts`, including refund ledger update/clawback/line-item cases); typecheck clean across workspaces.
- Blocked: RazorpayX settlement execution remains manual until credentials; email delivery remains Phase 7 (outbox rows only).

Goal: admin assigns model per order; marketplace and merchant-exporter ledgers stay separate; supplier POs work end to end.

Tasks:
1. Tables: `order_business_model`, `order_model_history`, `supplier`, `supplier_account`, `supplier_purchase_order`, `supplier_purchase_item`, `supplier_po_document`, `goods_receipt`, `order_expense`, `merchant_order_finance`.
2. Admin: model assignment before approval, lock at approval stage, change with reason + audit + revalidation; order detail shows model, finance summary, actions.
3. Marketplace flow: vendor notification/acceptance (add acceptance state), fulfilment existing shipment path, commission ledger (existing payout engine) linked to order + model, commission records displayed.
4. Merchant-exporter flow: seller = Indikartz on invoice (PDF seller switch by model), create supplier PO (choose existing vendor as supplier or external supplier), supplier app: PO inbox, confirm/reject, upload invoice/dispatch status, goods receipt/QC notes; purchase cost + expenses recorded; margin report.
5. Refunds: request/approve/process records; marketplace reverses ledger/settlement; merchant-exporter reduces revenue/margin.
6. Documents: invoice seller/business-model aware; export docs generated only from validated order data.

Acceptance (Scenarios E, F):
- E: marketplace order → vendor accepts, fulfils, commission + TDS computed, payout settlement tracked, marketplace report correct.
- F: merchant-exporter order → supplier PO created/confirmed, supplier cost recorded, Indikartz customer invoice, expenses tracked, gross margin correct; marketplace commission not applied.
- Model change on locked order requires reason; audit row written; financials revalidated.

Blocked: none for core; settlement execution via RazorpayX still manual until credentials.

---

## Phase 6 — Export operations, shipping, compliance

Status: ✅ complete 2026-12-17 — multi-shipment, responsibility/tracking-events, shipping config admin + live PDP estimate, export ops workspace + shipment exceptions, compliance records + private docs with admin verification, and provider adapters + supplier dispatch feed all implemented, tested and live-verified. Live carrier API wiring (real rates/labels/tracking) is the only deferred piece and activates when Shiprocket/ClickPost credentials are provided; the manual driver covers the workflow until then.

- Multi-shipment slice: new `vendor_shipment_item` table + migration (`shipment_id`, `order_line_item_id`, `quantity`) on the existing `vendor_shipment` header (multiple rows per order + vendor already allowed). `POST /vendor/orders/:id/shipment` accepts optional `items[]`, validates vendor ownership and remaining unshipped quantity, and creates a new split shipment per call; omitting `items` keeps the legacy upsert, and `shipment_id` updates/delivers an existing shipment. Pure rules in `src/lib/shipment-rules.ts` (4 tests). Vendor `/orders` allocates quantities per line and lists all shipments; `/vendor/me` returns line IDs, remaining quantities and shipments with items. Buyer `/store/order-status/:id`, admin order detail and the vendor/storefront/admin UIs render every shipment with its items. `POST /admin/payouts/run` settles a vendor line only once delivered shipments cover its full quantity, dedupes by `line_item_id`, and falls back to whole-order coverage for legacy shipments with no item rows. Live verified: order #6 split 2 units across two deliveries (first delivery did not settle; second settled one ledger row), and order #2 through the vendor portal proxy; legacy order #1 still settles.
- Responsibility + tracking events slice: `vendor_shipment.responsibility` (`vendor_managed | indikartz_managed | combined`) and `vendor_shipment_event` (`status`, `location`, `note`, `source`) with additive migration and 2 more rule tests (36 total). Shipment create/status changes auto-record events; vendor `POST /vendor/orders/:id/shipment` appends manual `event` updates; audited `POST /admin/orders/:id/shipments/:shipmentId` (`order.shipment.update`) sets responsibility and/or appends an event (delivered event delivers the shipment). Vendor `/orders`, storefront tracking and admin `/orders/[id]` render timelines; admin has the responsibility/event form and vendor has a tracking-update form. Live verified: order #3 auto `shipped` → vendor `in_transit` → admin `out_for_delivery` + `combined` → admin portal form `indikartz_managed` + `delivered` across all APIs/UIs; order #2 manual `in_transit` then vendor `delivered` event via portal proxy; invalid status 400.
- Shipping config admin + live PDP estimate slice: admin `/shipping` page + `/api/shipping` form proxy (RBAC `shipping` for admin/ops) manage existing `country_shipping_rule` rows through audited `GET/POST /admin/shipping-rules` — allowed/blocked, rupee fees stored as paise, duty/tax %, clearable delivery days, blocked reason. Storefront `PdpShippingEstimator` calls `POST /store/checkout/estimate` via `/api/checkout/estimate` with product/variant/quantity and destination/PIN, renders live display-currency subtotal/shipping/handling/duty/tax/landed total, live days and blocked/MOQ reasons. Pure form/request helpers tested (3 admin + 2 storefront new tests; 46 workspace tests total). Live verified: admin US rule edit reflected in estimate, day clearing, AE blocked with custom reason, then original rules restored; all 4 app builds + typecheck clean.
- Export ops workspace + exceptions slice: `export_operation` (unique order, stage `awaiting → docs_approved → dispatched → delivered`, document checklist, shipping instructions, customs status, stamps) and `shipment_exception` (`delayed | damaged | lost | customs_hold`, `open → resolved` with note/resolution) with additive migration and pure rules (3 tests; 39 backend total). Audited `admin`/`ops` routes `GET /admin/export-ops` + `POST /admin/export-ops/:orderId` (`checklist`, `details`, `status`, `exception-open`, `exception-resolve`) gate docs approval on a complete checklist and block dispatch/delivery while exceptions are open, recording status history + audit rows. Admin `/export-ops` queue (RBAC area `export-ops`, nav, `/api/export-ops` proxy) links to existing pdfkit document endpoints; admin order detail shows export state; admin/vendor/storefront APIs and UIs surface exceptions. Verified live on order #1 through the full stage machine and exception open/resolve; all 4 app builds, typecheck and tests clean.
- Compliance records + private docs + admin verification slice: Additive migrations add `content_base64` to `vendor_kyc_document` & `product_document`, `verification_status/verified_by/verified_at` to `product_country_availability` & `product_export_compliance`; 32 legacy `vendor_kyc_document` rows migrated to `private://vendor-kyc-document/<id>` format. `isProductAvailable` in `catalog-pricing.ts` gates unverified destination rows; `checkout-estimate.ts` reports pending/rejected destination messages. Vendor `POST /vendor/applications/kyc` now accepts base64 content only, rejects external `file_url`/bad MIME/duplicates, and returns signed download URLs; `/vendor/applications/me/documents/:docId` supports vendor bearer download; `GET /private-documents/:scope/:id` serves signed link downloads without auth/publishable key with timing-safe signature check and `no-store`/`nosniff`. Vendor products route stores private product docs with `file_key = private://product-document`. Admin routes `GET/POST /admin/compliance` (`verify_product`, `set_country`, `update_compliance` with audit), `GET /admin/compliance/documents/:docId`, `GET /admin/vendor-applications` with doc metadata, `GET/POST /admin/vendor-applications/:id/documents/:docId` stream + review, and `POST /admin/vendors/:id/kyc`. Admin app adds `/compliance` UI page, rewrites `/vendors` UI with vendor KYC verify/reject and application document review, adds `compliance` RBAC area and nav item. Live verified via smoke test: destination gating, admin proxy compliance actions, private KYC base64 upload, vendor bearer stream, signed link no-auth stream, link tamper rejection, admin doc stream + review, admin vendor KYC status update, product compliance doc download, admin UI pages `/compliance` and `/vendors` rendering clean. 56 workspace tests pass (5 admin + 7 storefront + 44 backend); `npm run typecheck`, Next.js app builds, and `git diff --check` all clean.
- Provider adapters + supplier dispatch feed slice: `src/lib/shipment-providers.ts` (pure, 6 tests) registers a `manual` driver as the default configured adapter — deterministic mock rates in paise (domestic IN cheaper than export legs; express ×1.5 / economy ×0.85; weight-scaled), mock label URL and a 3-event mock tracking timeline, every output flagged `mock: true` — plus `shiprocket`/`clickpost` stub drivers that throw `ProviderNotConfiguredError` until owner credentials exist. Audited `GET/POST /admin/shipping/provider-test` (admin/ops) runs a driver end to end; admin `/shipping` gains a provider test section (driver badges + country/weight/service-level form + `/api/shipping/provider-test` proxy with banners). Supplier dispatch feed: `updateSupplierPoStatus` (shared by the supplier portal and admin PO routes) feeds an `in_transit` `vendor_shipment_event` (source `provider_webhook`) onto every shipment for the order plus an `order_status_history` row when a PO moves to `dispatched`, so buyer tracking and admin order detail show supplier dispatch without UI changes. Live verified via smoke: fixture PO → supplier confirm (no feed rows) → admin dispatch → 2 events + history + synced expense surfaced in admin detail and buyer tracking, fixture cleaned up with counts restored; provider test verified live (manual quote/label/tracking, stub 400, UI banner). 62 workspace tests pass; typecheck + admin build clean.

Goal: export ops dashboard, multi-shipment handling, provider adapters, document checklist, exceptions, compliance verification.

Tasks:
1. ~~Shipping: `shipment` extensions, `shipment_item`, multiple shipments per order, responsibility (vendor/Indikartz/combined), `country_shipping_rule` config, tracking events; replace static PDP estimator with real estimate endpoint.~~ ✅
2. ~~Provider adapter (manual/fake driver default) + Shiprocket/ClickPost adapters when credentials exist; shipping config admin (zones/rates/countries/models/restrictions).~~ ✅ (manual driver default + stub adapters; live carrier adapters need owner credentials)
3. ~~Export ops dashboard (`apps/admin`, area `export-ops` / ops role): orders awaiting export processing, responsibility assignment, document checklist, generate/review/approve commercial invoice + packing list using existing pdfkit engine, shipping instructions, customs status, tracking, exceptions (delayed/damaged/lost/customs hold) workflow.~~ ✅
4. ~~Compliance records: country/product eligibility verified by admin, compliance docs private storage with signed links; any existing `/static` KYC links reviewed and moved private.~~ ✅
5. ~~Supplier/vendor dispatch updates feed shipment status.~~ ✅

Acceptance:
- Ops can take an export order from awaiting → docs approved → dispatched → delivered; exception logged and resolved.
- Shipment can be split into multiple shipments; buyer tracking shows each.
- Documents generated from validated data only; draft/final states enforced.

Blocked: live carrier rates/labels/tracking require Shiprocket/ClickPost credentials; admin config + manual tracking work without them.

---

## Phase 7 — Payments, email, notifications

Status: 🟡 part 4 (Razorpay checkout) 2026-12-19 — live Razorpay adapter wired behind `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`: `createIntent` calls the Orders REST API, `refund` calls `/payments/:id/refund` with status mapping, Checkout handler HMAC (`<order_id>|<payment_id>`) verification added; `POST /store/checkout/razorpay` + `POST /store/checkout/razorpay/verify` (idempotent capture with webhook via advisory lock), storefront Razorpay option + Checkout.js form + resume button via `order.payable_provider`, Razorpay checkout deferral for `order.confirmed`/vendor notifications; `payment.captured` webhook matches the stored order id and stores the payment id for refunds. Covered by mocked-fetch/route tests (160 total); live test-mode payment pending owner keys. Part 3 (Stripe end-to-end) 2026-12-18 — live Stripe test-mode card checkout wired: storefront payment method selector + Stripe Payment Element, `POST /store/checkout/stripe` creates/resumes the PaymentIntent on the existing payment record, real `stripe listen` webhooks capture/fail/refund, admin retry and real Stripe partial refund verified end-to-end; duplicate webhooks ignored, refund webhooks update payment records to partially_refunded/refunded. Part 2 live Stripe adapter (`createIntent`/`refund`, unconfigured guard) + admin Settings live integration-status panel (`GET /admin/settings/integrations`). Part 1 complete 2026-12-17 — email dispatcher + templates + admin notifications page, payment provider adapter layer (manual/COD configured), signed webhook pipeline with idempotency ledger, payment records + admin reconciliation/retry, provider refund wiring, and event emails for order/dispatch/delivery/refund/KYC/product/registration all implemented and live-verified. RazorpayX payout execution remains manual until credentials.

Goal: real payment confirmation via webhooks, refunds through provider, transactional email via Resend.

Tasks:
1. 🟡 Stripe payment provider (international cards) + Razorpay provider (India) + COD flow; webhook routes with signature verification and idempotency; payment records on order; failure/retry/reconciliation views in admin finance. → Adapter layer + `POST /webhooks/payments/:provider` (real HMAC signature verification, unique-event-id idempotency with failed-event reprocessing), `payment_record` + `payment_webhook_event` tables, order-placed subscriber record creation, admin `/payments` (reconciliation + retry), live Stripe card checkout (`POST /store/checkout/stripe`, Storefront Stripe Payment Element, real `stripe listen` capture/failure webhooks, duplicate delivery ignored, admin retry after decline → captured) verified with owner test keys. Razorpay Orders/Refunds REST driver + Checkout.js flow + signature verify route (`POST /store/checkout/razorpay`, `/verify`) implemented 2026-12-19; mocked tests only until owner sets keys (no live test-mode payment yet).
2. ✅ Currency charging decision wired: `resolveChargeCurrency` documents + enforces INR charging with display currency preserved (pure, tested).
3. 🟡 Refunds processed through provider; statuses updated from webhooks. → Refund process route calls the provider refund driver (manual recorded locally; unconfigured providers fall back with `provider_warning`); Stripe refund live-verified end-to-end (`Refund.create` → real `charge.refund.updated`/`refund.updated` webhooks confirm matching `order_refund` rows and mark payment records `partially_refunded`/`refunded`; refunds no longer pass unsupported `currency` to Stripe). Razorpay refund driver wired to `/payments/:id/refund` (mocked tests); live refund pending owner keys.
4. ✅ Resend mailer adapter + `notification_outbox` dispatcher + templates for all spec events; dev log driver; signed secure links for private docs (Phase 6). → `mailer.ts` (log default, Resend with key), `email-templates.ts` registry, `notification-dispatcher.ts`, */15 job, event wiring for registration/welcome, order confirmed, dispatched, delivered, refund, payment confirmed/failed, vendor KYC, product approved; admin `/notifications` page with dispatch + retry.
5. ✅ Admin notifications/settings pages. → `/notifications` done; `/payments` done; Settings page integration-status panel backed by `GET /admin/settings/integrations` (secret-free provider/webhook/carrier/email + Meilisearch/R2/Sentry status; admin only, static commission table removed).

Acceptance:
- Test-mode Stripe and Razorpay payments complete, webhook confirms order, duplicate webhook ignored; refund works; failed payment can retry. (Stripe verified live in test mode; Razorpay code-complete + mocked-tested, live run pending keys.)
- Emails queued/sent for registration, RFQ, quote, order, dispatch, delivery, refund; failure recorded.

Blocked: needs owner-supplied Razorpay/RazorpayX test keys, Resend API key + verified sender domain (Stripe test keys supplied, live test-mode verified).

---

## Phase 8 — Finance reporting, security, launch readiness

Status: 🟡 part 8 2026-12-19 — **reviews/tickets route integration tests** added (`reviews-tickets-routes.test.ts`, 3 tests: review lifecycle/ownership/moderation/public masking, buyer ticket lifecycle/ownership/operator reply/status/closed guard, vendor identity + cross-requester isolation) using an in-memory Medusa service stub, so these flows now run automatically under `npm test` and CI. Part 7 2026-12-19 — **finance reconciliation deep-dive**: refund processing syncs the captured payment record status (`partially_refunded`/`refunded`), refund-clawback `settlement_adjustment` rows carry `applied_payout_id` and are deducted on the vendor's next payout run, and new `buildFinanceReconciliation` + `GET /admin/reconciliation` + admin `/reports` section flag payment/order mismatches, refund drift and provider-ref issues, payout ledger math/lifecycle, pending adjustments and unmatched processed webhooks (11 new backend tests incl. route guards; 163 total). Part 6 2026-12-19 — Scenarios A–G automated acceptance suite + admin role-isolation suites added and CI workflow `.github/workflows/ci.yml` (tests + typecheck + lint + Next builds) authored; ESLint flat config added monorepo-wide (`eslint.config.mjs`, 0 errors / 9 advisory warnings); all eight static pages now fully translated into the 7 storefront locales with a structure-parity test; **R2 production file storage wired** (env-driven S3-compatible Medusa file provider with local fallback + admin status); **Razorpay live adapter + storefront Checkout.js flow** wired (Orders/Refunds REST, Checkout signature verify route, webhook payment-id capture, payable-provider resume; mocked tests, live test-mode pending keys); `package-lock.json` refreshed so CI’s `npm ci` resolves; launch docs complete — `doc/DEPLOYMENT_GUIDE.md`, `doc/ENVIRONMENT.md`, `doc/KNOWN_LIMITATIONS.md` + `.env.example`/README aligned; security hardening + static public pages + finance CSV exports + reviews + support tickets (item 3), vendor-portal ticket UI + buyer/vendor/supplier notifications centres (fixed buyer notifications matching) + TESTING_REPORT.md + API_DOCUMENTATION.md + EXPORT_WORKFLOWS.md (items 1, 2, 5) remain complete. Workspace tests 163/163. Remaining: external provider settlement import; deployment (item 6) blocked on owner's GitHub remote, hosting accounts, legal entity details and provider credentials; live Razorpay test-mode verification.

Goal: complete dashboards, tests, hardening, docs, deployment checklist.

Tasks:
1. 🟡 Finance/reporting: commissions, vendor settlements, supplier purchases, merchant-exporter margins, refunds, reconciliation; admin reports page; CSV export where useful. → CSV export done (summary/ledger/adjustments/payouts/merchant_orders); reports page rendered aggregates and now includes the Finance reconciliation report (`GET /admin/reconciliation`). Clawbacks from refunded paid lines are applied on the next payout run; processing a refund syncs payment-record status. Remaining: no external provider settlement import.
2. 🟡 Buyer/vendor/supplier/admin dashboards completion: reviews (post-delivery, moderated), support tickets, notifications centre; static public pages (About, How it works, Export & shipping, Contact, FAQ, Privacy, Terms, Returns). → Reviews + tickets + all 8 static pages done — and now fully translated: the page body copy lives in `lib/i18n/pages/<locale>.ts` (en/hi/ta/ar/fr/de/es) with a structure-parity test so no locale can drift. Vendor-portal ticket UI + buyer/vendor/supplier notifications centres done (fixed buyer centre reading only `customer` rows while outbox writes `buyer`; shared `listNotificationCentre` + tests). Supplier portal ticket UI not requested/planned.
3. ✅ Security: rate limiting (Redis), CSRF origin checks, input validation audit, private file storage + signed URLs for all sensitive docs, webhook verification tests, dependency audit review. → Rate limiting + CSRF live-verified; input validation audit done (all store routes validated); private docs + signed links live from Phase 6; webhook signatures verified live; dependency audit reviewed (0 critical, 2 unpinned build-tooling highs).
4. 🟡 Testing: automated tests for pricing resolution, eligibility blocking, RFQ state machine, quote→order, model assignment/lock, margin vs commission separation, refunds, role isolation, Scenarios A–G; build/typecheck in CI once owner approves GitHub remote. → Scenario suite added (`phase8-scenarios.test.ts`: A–G acceptance paths incl. landed fees/FX, business tier + RFQ routing, quote acceptance gates, payout commission/TDS split with merchant-exporter exclusion, model lock + reason-gated audited change + margin recompute, blocked non-export/unverified destinations), role-isolation suites (`admin-rbac.test.ts` backend guards, `apps/admin/lib/rbac.test.ts` UI matrix), finance reconciliation suite (`finance-reconciliation.test.ts` + `reconciliation-route.test.ts`) and reviews/tickets route integration suite (`reviews-tickets-routes.test.ts`: full review lifecycle/moderation/masking, buyer + vendor ticket ownership and operator reply/status/closed guards). Workspace tests 163/163. CI workflow `.github/workflows/ci.yml` runs tests + typecheck + lint + the four Next builds (activates once a GitHub remote exists); ESLint flat config added monorepo-wide (`eslint.config.mjs`): 0 errors, 9 advisory React Compiler warnings.
5. ✅ Deliverables docs: `doc/API_DOCUMENTATION.md`, `doc/EXPORT_WORKFLOWS.md`, `doc/DEPLOYMENT_GUIDE.md`, `doc/TESTING_REPORT.md`, env var reference, known limitations/legal decisions. → API docs, export workflows and testing report current; new `doc/DEPLOYMENT_GUIDE.md` (runbook: backend build with `DISABLE_MEDUSA_ADMIN=true`, Worker deploys, provider/webhook setup, release order, post-deploy smoke checklist, troubleshooting), `doc/ENVIRONMENT.md` (every variable read by code: scope, required/default, effect), `doc/KNOWN_LIMITATIONS.md` (technical limits + owner decision checklist); `.env.example` aligned with what the code actually reads; README links updated.
6. ⬜ Deployment: Cloudflare Workers (frontend, already wired), Railway backend, managed Postgres backups/PITR, R2, domain/TLS, monitoring. → **R2 file storage is now wired in code** (`medusa-config.ts` picks the S3-compatible provider from the `R2_*` env vars, local fallback otherwise; admin Settings reports the live provider) — the owner only has to create the bucket, make it public and set the variables. The rest still needs owner accounts.

Blocked / owner decisions:
- GitHub remote/visibility for CI to run (lint config is already in the repo).
- Legal entity state, GSTIN/IEC/AD code, incoterms defaults, seller legal name/address.
- Payment provider approval for marketplace settlement structure (Stripe Connect vs separate; Razorpay/RazorpayX).
- Carrier account (Shiprocket/ClickPost) and customs broker.
- Email sender domain (Resend).
- Production host accounts (Vercel/Railway/R2).

---

## Phase summary

| Phase | Scope | Status | Depends on |
|---|---|---|---|
| 0 | Audit + design docs | ✅ | — |
| 1 | Brand, buyer identity, business profiles, roles, supplier shell | ✅ | Phase 0 |
| 2 | Catalogue admin, units, pricing tiers, country availability | ✅ | Phase 1 |
| 3 | Pricing resolution, country/currency checkout, snapshots | ✅ | Phase 2 |
| 4 | RFQ + quotations | ✅ | Phase 3 |
| 5 | Dual business models, supplier POs, ledgers, refunds | ✅ | Phase 4 |
| 6 | Export ops, shipping, multi-shipment, exceptions | ✅ | Phase 5 |
| 7 | Stripe/Razorpay + webhooks, Resend emails | 🟡 | Phase 5/6 + Resend key; Razorpay live run pending keys |
| 8 | Reports, dashboards, hardening, tests, launch | ⬜ | Phases 1–7 |

In progress: Phase 6 — multi-shipment, responsibility/tracking events, shipping config admin + live PDP estimate, and export ops + shipment exceptions done; next: provider adapters, compliance records/private docs, supplier/vendor dispatch feed.
