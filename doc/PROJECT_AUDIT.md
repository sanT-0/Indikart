# Indikartz — Project Audit

Date: 2026-12-15
Scope: existing `Indikart` repository audited against the Indikartz Hybrid International B2B + B2C Export Marketplace specification.

> Brand decision: user-facing name becomes **Indikartz**. Internal npm workspace/package names (`@indikart/*`) stay unchanged. Existing `doc/` specs remain as historical planning; new canonical documents live in `docs/`.

---

## 1. Existing system at a glance

| Layer | What exists | Path |
|---|---|---|
| Backend | Medusa v2 (`@medusajs/medusa` 2.23.2) + 6 custom modules | `packages/medusa` |
| Database | PostgreSQL 16 (Docker `indikart-postgres`, DB `indikart`) | `docker-compose.yml` |
| Cache / queues | Redis 7 (cache, event bus, workflow engine, locking) | `docker-compose.yml` |
| Search | Meilisearch v1.11 (backend indexes published products; storefront queries `/products?q=`) | `packages/medusa/src/lib/search.ts`, `apps/storefront/lib/search.ts` |
| Storefront | Next.js 16.5.1, React 19.2, Tailwind, TypeScript | `apps/storefront` (port 3000) |
| Vendor portal | Next.js 16.5.1, React 19.2 | `apps/vendor` (port 3100) |
| Admin dashboard | Next.js 16.5.1, React 19.2 | `apps/admin` (port 3200) |
| Shared UI | `Button`, `Input`, `Label`, `Card`, `Badge`, `Skeleton`, formatters | `packages/ui` |
| Files | Medusa local file provider (`packages/medusa/static/`, gitignored) | `medusa-config.ts` |
| PDFs | `pdfkit` 0.21 | `packages/medusa/src/lib/invoice-pdf.ts` |
| One-command dev | `npm run dev:all` (Docker + backend + 3 apps) | `scripts/dev-all.sh` |
| Tests | 5 storefront unit tests + 3 invoice format tests | `apps/storefront/lib/products.test.ts`, `packages/medusa/src/lib/invoice-format.test.ts` |

Deployment (frontend wired): GitHub Actions builds and deploys the four Next.js apps to Cloudflare Workers via OpenNext (`.github/workflows/deploy-cloudflare.yml`, see `docs/CLOUDFLARE_DEPLOY.md`). Backend target still pending: Railway (Medusa + Redis), managed Postgres, Cloudflare R2 for files.

---

## 2. Custom backend modules and tables

| Module (key) | Tables | Status |
|---|---|---|
| `vendor` (`vendor`) | `vendor`, `vendor_application`, `vendor_bank_account`, `vendor_capability`, `vendor_kyc`, `vendor_kyc_document`, `vendor_shipment`, `vendor_payout` | Used by onboarding, products, shipments, payouts |
| `export-compliance` (`export_compliance`) | `hs_code`, `commercial_invoice`, `packing_list`, `certificate_of_origin`, `shipping_bill`, `brc_firc`, `export_license`, `reconciliation`, `tds_record` | `hs_code` seeded/used for product compliance; most others are schema only |
| `shipping` (`shipping`) | `shipping_zone`, `shipping_rate`, `shipment`, `tracking_event` | Schema only — no workflow wired |
| `payout` (`payout`) | `payout_ledger`, `vendor_payout` | Used by payout engine |
| `admin_audit` (`audit`) | `admin_audit_log` | Used by RBAC/audit feature |
| `product-extension` (`product_extension`) | `product_export_compliance`, `product_domestic_compliance` | Used by seed, vendor product wizard, PDFs |
| Links | `product-vendor`, `product-export-compliance`, `product-domestic-compliance` | In `packages/medusa/src/links/` |

Medusa core provides carts, line items, addresses, inventory levels, stock locations, orders, payment sessions, regions, products, variants, prices, and customer/user/vendor auth identities.

---

## 3. API surface (custom routes)

### Store (`/store/*`)
- `GET /store/catalog` — published products with vendor + prices + compliance metadata.
- `GET /store/vendors`, `GET /store/vendors/:id` — vendor storefront data.
- `GET /store/products/:id/domestic-compliance`, `GET /store/products/:id/export-compliance`.
- `GET /store/order-status/:id?email=` — guest order tracking (items, totals, per-vendor shipments).
- `GET /store/order-status/:id/documents?email=` — buyer invoice PDF (GST or commercial, auto-picked).
- Order creation/payment uses Medusa core `/store/carts*` via `apps/storefront/lib/store-client.ts`.

### Vendor (`/vendor/*`, actor `vendor`)
- Application flow: `POST /vendor/applications`, `GET /vendor/applications/me`, `POST .../business-details`, `POST .../kyc`, `GET .../kyc-upload-url`, `POST .../payout-setup`, `POST .../agreement`.
- `GET /vendor/me`.
- `GET|POST /vendor/products` — list own products; create draft product with variants, prices, inventory, compliance rows, vendor + shipping-profile links.
- `POST /vendor/uploads` — image upload (validated type/size, max 4 MB).
- `POST /vendor/orders/:id/shipment` — create/update shipment for own order (vendor isolation enforced → 404 otherwise).

### Admin (`/admin/*`, actor `user` with `user.metadata.role`)
Roles: `admin`, `ops`, `finance`, `support` (unknown defaults to `support`).

| Route | Allowed roles |
|---|---|
| `GET /admin/me` | all |
| `GET /admin/audit` | admin |
| `GET /admin/dashboard`, `GET /admin/orders` | all |
| `GET /admin/vendors` | admin, ops, support |
| `POST /admin/products/:id/moderate` + audit | admin, ops |
| `GET /admin/payouts`, `POST /admin/payouts/run`, `POST /admin/payouts/:id` + audit | admin, finance |
| `GET /admin/orders/:id/documents?kind=auto\|gst\|commercial\|packing` | all |
| Medusa built-in `/admin/products*`, `/admin/orders*` (middleware) | products: admin/ops; orders read: all, write: admin/ops |
| Medusa built-in `/admin/users*`, `/admin/invites*` (middleware) | admin |

---

## 4. Frontend pages

### Storefront
- `/` home, `/products` catalog + search/filters, `/products/[handle]` PDP.
- `/cart`, `/checkout` (guest email only), `/order/[id]` guest tracking + invoice download.
- `GET /api/order-documents` proxy for buyer PDF.
- i18n: `en`, `hi`, `ta`, `ar` (RTL), `fr`, `de`, `es`; cookie `indikart-locale`; server `getT()` + client provider; header/mobile language switcher.
- PDP shipping estimator is **static display only** (country list US/GB/AE/DE/SG, hardcoded days; no API call).
- Currency: INR charged; USD shown as display hint at a fixed seed ratio.

### Vendor portal
`/login`, overview, `/products`, `/products/new` (4-step wizard), `/orders` (per-order ship form + mark delivered), `/payouts`, `/settings`.

### Admin
`/login`, overview KPIs, `/orders` (with Invoice + Packing list links), `/products` (moderation queue + price/stock edits), `/vendors`, `/payouts` (run cycle + mark paid/failed), `/content`, `/reports`, `/settings`, `/audit`. `content`, `reports`, `settings` are thin/placeholder pages.

---

## 5. Working end-to-end today

- Vendor onboarding (register → business details → KYC upload → payout setup → agreement).
- Vendor product creation as `draft` with prices, inventory, compliance data, images.
- Admin moderation: publish/unpublish, reject with reason, price/stock edit; Meilisearch reindex on publish/unpublish.
- Storefront live catalog from backend with offline sample fallback; search; cart backed by a real Medusa cart; checkout through manual payment provider (`pp_system_default`); order saved in Postgres.
- Guest order tracking with per-vendor shipments; vendor shipment reporting; admin view.
- Payout engine: delivered shipments → per-line ledger with vendor commission % + TDS 1% u/s 194-O → grouped `vendor_payout`; admin run/mark paid or failed. Idempotent on rerun.
- Order paperwork: GST tax invoice (IN + INR), commercial invoice (other), packing list; DRAFT stamp when seller GSTIN/IEC missing.
- Admin RBAC (4 roles) enforced in custom routes, selected Medusa built-in routes, admin nav and page gates; append-only audit log for moderation/payout actions.
- Storefront i18n across 7 locales; RTL Arabic.

---

## 6. Incomplete, broken or risky

| Area | Finding | Severity |
|---|---|---|
| Buyer accounts | No customer auth, `/account`, addresses, order history, reviews or support. Checkout is guest-only. | High (spec) |
| Business buyers | No company profile, verification, wholesale tiers, RFQ. | High (spec) |
| Pricing | One INR + one USD price per variant; no wholesale price, tiers, MOQ/max, units. No price audit. | High (spec) |
| RFQ / quotation | Does not exist. | High (spec) |
| Business models | Order has no `business_model`; no supplier entity/portal, no supplier POs, no merchant-exporter margin ledger. | High (spec) |
| Countries / currencies | No destination availability, country admin, per-country shipping/tax rules, currency snapshot on orders. | High (spec) |
| Payments | Only Medusa manual provider. Stripe/Razorpay/RazorpayX env vars exist but no code. No webhook handling, refunds or idempotency. | High |
| Shipping | `shipping_zone`/`shipping_rate`/`shipment`/`tracking_event` tables unused. No live rates/labels. PDP estimator hardcoded. | High |
| Export ops | Compliance tables mostly unused; no ops dashboard, checklist, exception workflow. Shipment model is one row per order+vendor. | Medium |
| Emails | Resend env var exists; no sending, templates or notifications. | Medium |
| Admin placeholders | `content`, `reports`, `settings` pages are stubs. | Medium |
| Categories | Category is product metadata/static sample data; no category module or admin CRUD. | Medium |
| Public pages | No About, How it works, Export/Shipping info, Contact, FAQ, Privacy, Terms, Returns. | Medium |
| Files | Local provider serves `/static` publicly; no private documents or signed URLs; R2 not wired. | Medium (security) |
| Security | No rate limiting, CSRF tokens or security-focused integration tests; uploads validated (type/size) but stored publicly. | Medium |
| Built-in admin mutations | Role-gated but not written to the audit log. | Low |
| India domestic | Works (INR, GST invoice) but is outside the export-only spec; kept by owner decision. | Info |

---

## 7. What is reusable (do not rebuild)

- Medusa core: carts, inventory, orders, payments plumbing, workflows, customer/user/vendor auth.
- Three-app shell, shared `@indikart/ui`, Tailwind config, design tokens.
- Auth pattern: emailpass per actor + HttpOnly session cookie in each Next app; RBAC helper (`packages/medusa/src/lib/admin.ts`, `apps/admin/lib/rbac.ts`).
- Product/vendor linking, compliance extension rows, HS code table.
- PDF engine (`order-documents.ts`, `invoice-pdf.ts`) — extend with seller/business-model data.
- Meilisearch indexing and storefront hydration.
- i18n dictionaries/provider and locale switcher.
- Audit module (`admin_audit`) — extend to pricing, RFQ, model assignment, POs.
- Payout ledger structure — keep for marketplace; build a separate margin ledger for merchant-exporter.

---

## 8. Gap map against the specification

| Spec section | Status | Notes |
|---|---|---|
| 1 Audit | ✅ this document | |
| 2 Identity / buyer types | ⬜ | No buyer accounts or business profiles |
| 3 Catalogue | 🟡 | Product basics yes; missing dynamic categories, units, MOQ/max, wholesale/tier pricing, destination availability, packaging/dimensions, product documents |
| 4 Hybrid pricing | ⬜ | |
| 5 Checkout + RFQ | 🟡 | Direct checkout exists (retail); RFQ engine absent |
| 6 Dual business models | ⬜ | Marketplace payout logic exists; merchant-exporter model absent |
| 7 Shipping | ⬜ | Tables exist unused |
| 8 Countries / currencies | 🟡 | INR→USD display hint only |
| 9 Roles | 🟡 | 4 staff roles; missing buyer/business/supplier roles |
| 10 App areas | 🟡 | Public site partial; buyer/supplier/export-ops dashboards missing; admin many gaps |
| 11 Data design | 🟡 | Strong core; B2B tables missing; money stored as Medusa numeric/minor units already (keep integers) |
| 12 Security | 🟡 | Auth/RBAC/upload validation exist; rate limits, CSRF, signed URLs, webhook verification missing |
| 13 Email / notifications | ⬜ | |
| 14 Payments | ⬜ | Manual only |
| 15 Technical stack | ✅ decision | Keep Medusa/Next/Postgres (see `PLATFORM_ARCHITECTURE.md`) |
| 16 Phases | ✅ planned | See `IMPLEMENTATION_ROADMAP.md` |
| 17 Scenarios A–G | ⬜ | Scenario A partially possible (India only, retail); B–G not |

**Overall:** the B2C marketplace foundation is real and working (~35–40% of the spec surface). The B2B, RFQ, supplier, second business model, live payments/shipping and email layers are not built.

---

## 9. Brand / naming audit

- Current name in UI, emails, PDFs and docs: **Indikart**.
- Target: **Indikartz** (user-visible copy, metadata, PDFs, emails, docs).
- Internal package scope `@indikart/*`, DB name, container names and directory can stay (no functional impact, avoids a risky bulk rename). Rename directory only if the owner wants it.

---

## 10. Preserve list

- Existing orders, vendors, products, payouts and audit rows.
- Additive migrations only; no destructive schema changes.
- Existing auth/session models per app until the identity phase intentionally extends them.
- Existing storefront design system and i18n.
- India domestic checkout continues to work while export features are added.
