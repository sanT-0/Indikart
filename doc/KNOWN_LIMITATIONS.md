# Indikartz — Known Limitations and Owner Decisions

Two lists: what the build cannot do yet (technical), and what only the owner can
decide or supply (commercial/legal/infrastructure). The statutory checklist lives
in `doc/LEGAL_COMPLIANCE.md`; this file is the launch-readiness view.

## 1. Technical limitations

| Area | Limitation | Impact / workaround |
|---|---|---|
| Payments | Razorpay adapter is wired (Orders/Refunds REST + Checkout signature verification) but live-mode untested | Razorpay works with owner test keys set (`RAZORPAY_KEY_ID`/`SECRET` + `NEXT_PUBLIC_RAZORPAY_KEY_ID`); code paths are covered by mocked tests only until a real test-key payment runs. RazorpayX payout execution is still manual. |
| Carriers | Shiprocket/ClickPost/EasyPost are stubs | Shipping works end-to-end on the `manual` driver (owner records labels/tracking by hand). Live rates/labels need credentials. |
| Email | No Resend key configured | Emails are written to `notification_outbox` and printed by the log mailer; nothing reaches an inbox. |
| Files | Public uploads (product images) use R2 when `R2_*` env vars are set, otherwise the local `file-local` provider | Without R2 the files live on the backend disk and are lost on redeploy — the admin Settings panel shows which provider is live. Sensitive documents (KYC, PO, RFQ attachments) are stored inline in Postgres and are safe either way. |
| Search | Meilisearch optional | Without `MEILISEARCH_HOST` the storefront falls back to the in-memory catalogue filter (no typo tolerance/facets). |
| Backend build | Medusa v2.23.2 admin bundler fails on the upstream optional peer `@medusajs/admin-sdk` | Build with `DISABLE_MEDUSA_ADMIN=true`; the admin UI is our own Next app. |
| Payments in checkout | Online payments support Stripe and Razorpay (when their keys are set); offline/COD orders settle manually | `manual`/`cod` providers record pending payments that ops settle outside the platform. Razorpay live checkout requires automatic payment capture enabled in the Razorpay dashboard (the default). |
| Translations | Storefront chrome **and** all eight static pages are translated (Tamil, Hindi, Arabic RTL, French, German, Spanish, English) | Translations are machine-drafted for six locales — a native speaker must review them before launch. Product data stays in English. |
| Refunds | Reconciliation report detects refund drift; provider-side settlement imports are not wired | Admin `/reports` shows processed-vs-captured refunds, payment-status drift, missing provider refund refs and pending clawbacks; finance still resolves flagged rows manually. Refunds exceeding the captured amount are rejected (409). Clawbacks from refunded paid lines are deducted from the vendor's next payout run. |
| Payouts | RazorpayX payout execution is manual; Stripe Connect is not implemented | Marketplace settlement is recorded in ledgers/payouts and paid out manually. |
| CI | `.github/workflows/ci.yml` exists but never runs until the repo has a GitHub remote | Push/PR checks are inactive; local `npm test` + `npm run typecheck` are the gate. |
| Linting | ESLint flat config covers the monorepo; 9 advisory warnings remain | `react-hooks/set-state-in-effect` in nine storefront components (data-loading effects). Not errors, so CI stays green; revisit if those screens are refactored. |
| Load testing | No performance/load test suite | Capacity for launch volume is untested. |
| Observability | Sentry is status-only (DSN check) | No error reporting pipeline configured yet; logs are the backend stdout. |
| Medusa admin | Disabled in production | No Medusa-native admin UI; use the Indikartz admin app. |

## 2. Owner decisions and accounts required

### Legal / tax (blocks real invoicing)
- [ ] Legal entity registered (proprietorship/LLP/private limited) and the seller
      name on invoices decided.
- [ ] GSTIN (and state for place of supply) — invoices stay stamped **DRAFT**
      until `SELLER_GSTIN` is set.
- [ ] IEC (Import Export Code) for export shipments.
- [ ] PAN; final `SELLER_ADDRESS`, `SELLER_EMAIL`, `SELLER_PHONE`.
- [ ] Default incoterm (`EXPORT_INCOTERMS`, currently DDP) and port of loading.
- [ ] Privacy policy, terms, returns policy reviewed for the real entity (static
      pages exist; content needs legal review).

### Payments and settlement
- [ ] Stripe account (test → live) with the India/international capability needed;
      publishable + secret keys + webhook endpoint registered.
- [ ] Decide the settlement structure: Stripe Connect vs. separate vendor
      accounts vs. platform-held funds + manual payouts (current model is the
      last one).
- [ ] Razorpay account for INR and RazorpayX for payouts, if Razorpay is used:
      enable automatic payment capture, set `RAZORPAY_KEY_ID`,
      `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` on the backend and
      `NEXT_PUBLIC_RAZORPAY_KEY_ID` on the storefront, and register
      `https://api.<domain>/webhooks/payments/razorpay` (`payment.captured`,
      `payment.failed`, `refund.processed`, `refund.failed`).

### Logistics and customs
- [ ] Carrier account (Shiprocket or ClickPost) + credentials, and the customs
      broker for DDP shipments.
- [ ] Confirm per-destination shipping rules, duties and delivery windows in
      `country_shipping_rule` (seeded values are demo data).

### Platform accounts / infrastructure
- [ ] GitHub repository (private is fine) + remote → activates CI and the
      Cloudflare deploy workflow.
- [ ] Cloudflare account: Workers for the four apps, domain and TLS for
      `indikartz.com` + subdomains + `api.` subdomain.
- [ ] R2 bucket for product files (public read or a custom domain) plus the
      `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
      and `R2_PUBLIC_URL` variables — until then the backend keeps the local
      file provider and uploaded images are lost on redeploy.
- [ ] Managed Postgres with backups/PITR and a managed Redis instance.
- [ ] Backend host (Railway or container platform) with the build/start commands
      from `doc/DEPLOYMENT_GUIDE.md`.
- [ ] Resend account with a verified sender domain (`indikartz.com` or similar).
- [ ] Meilisearch instance if hosted search is wanted.

### Commercial
- [ ] Marketplace commission rate per vendor (default 12% in seed data) and TDS
      treatment confirmed against accounting advice.
- [ ] Refund and return policy per vendor, including who bears return shipping.
- [ ] Support email ownership/verification (`indikartzsupport@gmail.com` is the
      current default).

## 3. Definition of launch-ready

- [ ] Every box in section 2 is either done or consciously deferred.
- [ ] `doc/DEPLOYMENT_GUIDE.md` §8 smoke checklist passes against the deployed
      URLs.
- [ ] `npm test` (163 tests), `npm run typecheck` and the four Next builds are
      green on the release commit.
- [ ] Stripe live mode: one real card payment, one real refund, webhook
      signatures verified in production.
- [ ] Razorpay test-mode payment + refund (or live mode) with the Checkout
      handler verification and webhook both exercised.
- [ ] First real order fulfilled end-to-end: vendor accepts → ships → delivery
      event → payout ledger → invoice.
