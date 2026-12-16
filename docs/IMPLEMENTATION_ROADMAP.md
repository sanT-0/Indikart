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

Goal: export ops dashboard, multi-shipment handling, provider adapters, document checklist, exceptions.

Tasks:
1. Shipping: `shipment` extensions, `shipment_item`, multiple shipments per order, responsibility (vendor/Indikartz/combined), `country_shipping_rule` config, tracking events; replace static PDP estimator with real estimate endpoint.
2. Provider adapter (manual/fake driver default) + Shiprocket/ClickPost adapters when credentials exist; shipping config admin (zones/rates/countries/models/restrictions).
3. Export ops dashboard (`apps/admin`, area `export-ops` / ops role): orders awaiting export processing, responsibility assignment, document checklist, generate/review/approve commercial invoice + packing list using existing pdfkit engine, shipping instructions, customs status, tracking, exceptions (delayed/damaged/lost/customs hold) workflow.
4. Compliance records: country/product eligibility verified by admin, compliance docs private storage with signed links; any existing `/static` KYC links reviewed and moved private.
5. Supplier/vendor dispatch updates feed shipment status.

Acceptance:
- Ops can take an export order from awaiting → docs approved → dispatched → delivered; exception logged and resolved.
- Shipment can be split into multiple shipments; buyer tracking shows each.
- Documents generated from validated data only; draft/final states enforced.

Blocked: live carrier rates/labels/tracking require Shiprocket/ClickPost credentials; admin config + manual tracking work without them.

---

## Phase 7 — Payments, email, notifications

Goal: real payment confirmation via webhooks, refunds through provider, transactional email via Resend.

Tasks:
1. Stripe payment provider (international cards) + Razorpay provider (India) + COD flow; webhook routes with signature verification and idempotency; payment records on order; failure/retry/reconciliation views in admin finance.
2. Currency charging decision wired (charge in selected currency where provider allows, else documented INR charge with display).
3. Refunds processed through provider; statuses updated from webhooks.
4. Resend mailer adapter + `notification_outbox` dispatcher + templates for all spec events; dev log driver; signed secure links for private docs.
5. Admin notifications/settings pages (replace placeholder content/settings where relevant).

Acceptance:
- Test-mode Stripe and Razorpay payments complete, webhook confirms order, duplicate webhook ignored; refund works; failed payment can retry.
- Emails queued/sent for registration, RFQ, quote, order, dispatch, delivery, refund; failure recorded.

Blocked: needs owner-supplied Stripe test keys, Razorpay/RazorpayX test keys, Resend API key + verified sender domain.

---

## Phase 8 — Finance reporting, security, launch readiness

Goal: complete dashboards, tests, hardening, docs, deployment checklist.

Tasks:
1. Finance/reporting: commissions, vendor settlements, supplier purchases, merchant-exporter margins, refunds, reconciliation; admin reports page; CSV export where useful.
2. Buyer/vendor/supplier/admin dashboards completion: reviews (post-delivery, moderated), support tickets, notifications centre; static public pages (About, How it works, Export & shipping, Contact, FAQ, Privacy, Terms, Returns).
3. Security: rate limiting (Redis), CSRF origin checks, input validation audit, private file storage + signed URLs for all sensitive docs, webhook verification tests, dependency audit review.
4. Testing: automated tests for pricing resolution, eligibility blocking, RFQ state machine, quote→order, model assignment/lock, margin vs commission separation, refunds, role isolation, Scenarios A–G; build/typecheck in CI once owner approves GitHub remote.
5. Deliverables docs: `docs/API_DOCUMENTATION.md`, `docs/EXPORT_WORKFLOWS.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/TESTING_REPORT.md`, env var reference, known limitations/legal decisions.
6. Deployment: Vercel apps, Railway backend, managed Postgres backups/PITR, R2, domain/TLS, monitoring.

Blocked / owner decisions:
- GitHub remote/visibility for CI + ESLint.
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
| 4 | RFQ + quotations | ⬜ | Phase 3 |
| 5 | Dual business models, supplier POs, ledgers, refunds | ⬜ | Phase 4 |
| 6 | Export ops, shipping, multi-shipment, exceptions | ⬜ | Phase 5 |
| 7 | Stripe/Razorpay + webhooks, Resend emails | ⬜ | Phase 5/6 + keys |
| 8 | Reports, dashboards, hardening, tests, launch | ⬜ | Phases 1–7 |

Next: Phase 4 — RFQ + quotations.
