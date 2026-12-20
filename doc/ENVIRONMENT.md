# Indikartz — Environment Variable Reference

Every variable the code actually reads, where it belongs, and what happens when
it is missing. Copy `.env.example` to the locations in section 1 — those files
are gitignored; never commit secrets.

## 1. Where variables live

| File | Consumer | Notes |
|---|---|---|
| `packages/medusa/.env` | Medusa backend (all API routes, jobs, seed scripts) | gitignored |
| `apps/storefront/.env.local` | Storefront (public + Stripe.js) | gitignored; `NEXT_PUBLIC_*` is inlined at build time |
| `apps/admin/.env.local`, `apps/vendor/.env.local`, `apps/supplier/.env.local` | Portal server code | gitignored; only `MEDUSA_BACKEND_URL` is needed |
| Cloudflare Worker vars/secrets | The four Next apps in production | set per Worker; see `doc/CLOUDFLARE_DEPLOY.md` |
| `.secrets/neon.env` | Neon CLI / manual backend commands | gitignored, never compiled into a Worker; pull with `neon env pull --file .secrets/neon.env` |
| Host env (Railway/etc.) | Medusa backend in production | same names as `packages/medusa/.env` |

## 2. Medusa backend — core (required)

| Variable | Required | Default | Used by | Purpose |
|---|---|---|---|---|
| `DATABASE_URL` | yes | — | `medusa-config.ts` | Postgres connection string |
| `REDIS_URL` | yes | — | `medusa-config.ts` | Cache, event bus, workflow engine, locking |
| `JWT_SECRET` | yes | — | `medusa-config.ts` | Auth token signing |
| `COOKIE_SECRET` | yes | — | `medusa-config.ts` | Session cookie signing |
| `STORE_CORS` | yes | — | `medusa-config.ts` | Allowed storefront origin |
| `ADMIN_CORS` | yes | — | `medusa-config.ts` | Allowed admin origin |
| `AUTH_CORS` | yes | — | `medusa-config.ts` | Allowed origin for auth routes |
| `MEDUSA_WORKER_MODE` | no | `shared` | `medusa-config.ts` | Set to `worker` for separate worker processes |
| `DISABLE_MEDUSA_ADMIN` | no | unset | `medusa-config.ts` | Set `true` in production so the backend build skips the Medusa admin bundle |
| `BOOTSTRAP_ADMIN_EMAIL` | yes (bootstrap only) | — | `src/scripts/bootstrap.ts` | First production operator login email (`db:bootstrap`) |
| `BOOTSTRAP_ADMIN_PASSWORD` | yes (bootstrap only) | — | `src/scripts/bootstrap.ts` | First operator password, min 8 chars, hashed with scrypt; never logged |
| `BOOTSTRAP_ADMIN_ROLE` | no | `admin` | `src/scripts/bootstrap.ts` | One of `admin`, `ops`, `finance`, `support` |

## 3. Medusa backend — payments, email, documents

| Variable | Required | Default | Used by | Purpose |
|---|---|---|---|---|
| `STRIPE_API_KEY` | for Stripe | unset → provider stub | `payment-providers.ts` | Stripe secret key (test or live) |
| `STRIPE_WEBHOOK_SECRET` | for Stripe webhooks | unset → webhook 503 | webhook route | Verifies `Stripe-Signature` |
| `RAZORPAY_KEY_ID` | for Razorpay | unset → provider stub | `payment-providers.ts` | Razorpay key id (test or live); needs `RAZORPAY_KEY_SECRET` too |
| `RAZORPAY_KEY_SECRET` | for Razorpay | unset → provider stub | `payment-providers.ts`, verify route | Razorpay key secret (Orders/Refunds API auth + Checkout handler HMAC) |
| `RAZORPAY_WEBHOOK_SECRET` | for Razorpay webhooks | unset → webhook 503 | webhook route | Verifies `X-Razorpay-Signature` |
| `RESEND_API_KEY` | for real email | unset → log mailer | `mailer.ts` | Activates the Resend driver |
| `EMAIL_FROM` | no | `Indikartz <no-reply@EMAIL_SENDER_DOMAIN>` | `mailer.ts` | Resend sender identity |
| `EMAIL_SENDER_DOMAIN` | no | `indikartz.com` | `mailer.ts` | Sender domain when `EMAIL_FROM` is unset |
| `SUPPORT_EMAIL` | no | `indikartzsupport@gmail.com` | templates, admin settings | Support/ops recipient |
| `RFQ_ADMIN_EMAIL` | no | falls back to `SUPPORT_EMAIL` | `rfq-service.ts` | RFQ ops notifications |
| `PRIVATE_DOC_SECRET` | recommended | falls back to `JWT_SECRET` | `private-docs.ts` | HMAC key for signed document links — keep stable, links break if it changes |

## 4. Medusa backend — seller details, services

| Variable | Required | Default | Used by | Purpose |
|---|---|---|---|---|
| `SELLER_LEGAL_NAME` | for real invoices | blank → DRAFT stamp | invoice/commercial invoice | Legal seller name |
| `SELLER_ADDRESS` | for real invoices | blank | invoice | Registered address |
| `SELLER_GSTIN` | for real invoices | blank | invoice | GSTIN (India) |
| `SELLER_STATE` | no | blank | invoice | State for GST place of supply |
| `SELLER_IEC` | no | blank | invoice | Import Export Code |
| `SELLER_PAN` | no | blank | invoice | PAN |
| `SELLER_EMAIL` | no | `SUPPORT_EMAIL` | invoice | Seller contact on paperwork |
| `SELLER_PHONE` | no | blank | invoice | Seller contact on paperwork |
| `EXPORT_INCOTERMS` | no | `DDP` | invoice, RFQ terms | Default incoterm |
| `EXPORT_PORT_OF_LOADING` | no | blank | invoice | Port of loading |
| `MEILISEARCH_HOST` | no | unset → in-memory catalogue filter | `search.ts`, storefront `search.ts` | Meilisearch URL |
| `MEILISEARCH_API_KEY` | no | unset | `search.ts`, storefront `search.ts` | Meilisearch key |
| `R2_ACCOUNT_ID` | for R2 | unset → local file provider | `medusa-config.ts`, settings status | Cloudflare R2 account |
| `R2_ACCESS_KEY_ID` | for R2 | unset → local file provider | `medusa-config.ts`, settings status | R2 access key id |
| `R2_SECRET_ACCESS_KEY` | for R2 | unset → local file provider | `medusa-config.ts`, settings status | R2 secret key |
| `R2_BUCKET` | for R2 | unset → local file provider | `medusa-config.ts`, settings status | R2 bucket name |
| `R2_PUBLIC_URL` | no | `<bucket>.<account>.r2.cloudflarestorage.com` | `medusa-config.ts` | Public base URL for stored files (r2.dev or custom domain) |
| `R2_PREFIX` | no | none | `medusa-config.ts` | Optional key prefix inside the bucket |
| `SENTRY_DSN` | no | unset | settings status | Backend error reporting |
| `NEXT_PUBLIC_SENTRY_DSN` | no | unset | storefront | Browser error reporting |

## 5. Storefront (public)

| Variable | Required | Default | Used by | Purpose |
|---|---|---|---|---|
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | yes | — | `lib/store-client.ts` | Browser-visible API base URL |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | yes | — | all store API calls | Medusa publishable key header |
| `NEXT_PUBLIC_STORE_URL` | yes | — | links, receipts | Public storefront origin |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | for Stripe | unset → Stripe hidden | checkout page, Stripe.js | Stripe publishable key; enables the Stripe card option |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | for Razorpay | unset → Razorpay hidden | checkout page, Razorpay Checkout.js | Razorpay public key id; enables the Razorpay option (the backend also returns its live `RAZORPAY_KEY_ID` to the checkout session) |
| `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY` | no | unset | storefront search | Direct storefront search |

## 6. Admin, vendor, supplier portals (server-only)

| Variable | Required | Default | Used by | Purpose |
|---|---|---|---|---|
| `MEDUSA_BACKEND_URL` | yes | — | portal API clients | Server-side API base URL (never exposed to the browser) |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | no | — | portal redirect/proxy paths | Only if a portal builds absolute public URLs |
| `NEXT_PUBLIC_STORE_URL` | recommended | — | vendor links | Points vendors back to the buyer storefront |

## 7. Reserved but not read by code today

Present in `.env.example` for future adapters — setting them changes nothing
today: `RAZORPAYX_KEY_ID`, `RAZORPAYX_KEY_SECRET` (payout execution),
`SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `CLICKPOST_API_KEY`,
`CLICKPOST_API_SECRET`, `EASYPOST_API_KEY`, `CURRENCYLAYER_API_KEY`.

## 8. Rules

- No secret key ever goes into a `NEXT_PUBLIC_*` variable, a Worker var, or a
  tracked file. Only the publishable keys and URLs are public.
- Owner test keys live in the gitignored `packages/medusa/.env` and
  `apps/storefront/.env.local`; `.env.example` carries empty placeholders.
- **Never put server secrets in a root `.env`/`.env.local`/`.env.*` file.**
  OpenNext compiles those files into `next-env.mjs` inside the Cloudflare
  Worker. Database URLs, AWS/Neon credentials and bootstrap passwords belong
  in `.secrets/neon.env`, the host env, or GitHub Actions secrets only.
- Changing `JWT_SECRET`, `COOKIE_SECRET` or `PRIVATE_DOC_SECRET` invalidates
  sessions or already-issued document links — rotate them deliberately.
