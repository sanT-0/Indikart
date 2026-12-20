# Indikartz — Deployment Guide

Operational runbook for the running system (Medusa v2 backend + four Next.js 16
apps). The original design doc is `doc/DEPLOYMENT_INFRASTRUCTURE.md`; this file
describes what the code actually does today. Environment variables are listed in
`doc/ENVIRONMENT.md`, open gaps in `doc/KNOWN_LIMITATIONS.md`.

## 1. What runs where

| Piece | Where it runs | Notes |
|---|---|---|
| Storefront (buyer) | Cloudflare Worker `indikartz-storefront` | Next.js 16 via OpenNext; buyer account lives at `/account` |
| Admin dashboard | Cloudflare Worker `indikartz-admin` | Next.js 16; roles admin/ops/finance/support |
| Vendor portal | Cloudflare Worker `indikartz-vendor` | Next.js 16; port 3100 in dev |
| Supplier portal | Cloudflare Worker `indikartz-supplier` | Next.js 16; port 3300 in dev |
| Medusa backend (API) | Node host (Railway or any container) | Stays off Workers; port 9000 in dev |
| Postgres 16 | Managed Postgres | Orders, vendors, ledgers, RFQs, migrations |
| Redis 7 | Managed Redis | Cache, event bus, workflow engine, locking, rate limiting |
| Meilisearch 1.11 | Optional | Product search; falls back to the in-memory catalogue filter when unset |
| Cloudflare R2 | Optional | Production file storage (set `R2_*` env vars); local file provider otherwise |
| Resend | Optional | Transactional email; log mailer when `RESEND_API_KEY` is unset |
| Stripe / Razorpay | External | Payment intents, refunds, signed webhooks |
| Shiprocket / ClickPost | External | Carrier rates/labels/tracking; `manual` driver otherwise |

Backend URLs used by the apps:

- `NEXT_PUBLIC_MEDUSA_BACKEND_URL` — browser-visible API URL (Storefront).
- `MEDUSA_BACKEND_URL` — server-only API URL (Admin, Vendor, Supplier).

## 2. Local development

```bash
docker compose up -d          # postgres 5432, redis 6379, meilisearch 7700
cp .env.example packages/medusa/.env       # backend + owner credentials
cp .env.example apps/storefront/.env.local # public storefront values
npm install
npm run dev:all               # all five dev servers, logs in /tmp/indikart-*.log
```

| Service | URL |
|---|---|
| Backend | http://localhost:9000 (`/health` → 200) |
| Storefront | http://localhost:3000 |
| Vendor portal | http://localhost:3100 |
| Admin dashboard | http://localhost:3200 |
| Supplier portal | http://localhost:3300 |

First run:

```bash
npm run db:migrate --workspace=@indikart/medusa
npm run db:seed    --workspace=@indikart/medusa   # demo catalogue + accounts
npm run search:reindex --workspace=@indikart/medusa # only with Meilisearch
```

Seed credentials (dev only): admins `admin|ops|finance|support@indikart.test` /
`supersecret`; vendors `vendor1..10@indikart.test` / `Indikart@123`; buyers
`buyer1|business1@indikart.test` / `Buyer@123`; supplier
`supplier1@indikart.test` / `Supplier@123`.

## 3. Backend deployment (Node host)

Build and start commands (from the repo root):

```bash
DISABLE_MEDUSA_ADMIN=true npm run build --workspace=@indikart/medusa
npm run start --workspace=@indikart/medusa
```

`start` runs `medusa db:migrate --execute-safe-links` before `medusa start`, so a
fresh production database is migrated on first boot and pending migrations are
applied on later deploys. `--execute-safe-links` applies additive link tables
only and never prompts (link deletions/updates stay manual, matching the
additive-only migration policy). Both `build` and `start` append
`--max-old-space-size=1536` to `NODE_OPTIONS` (existing options are kept; the
appended flag overrides any smaller heap cap already present for the build or
service environment): `medusa build` alone needs ~700 MB heap and crashes with
`FATAL ERROR: Reached heap limit` on Railway's default heap cap if left unset.
`start` also passes `--port "${PORT:-8080}"`, so the server listens on 8080
(Railway's healthcheck target) even if `PORT` is not set; an explicit `PORT`
still wins. Cold boot is heavy: locally `db:migrate` + `medusa start` took
~2 minutes against Neon, and `medusa start` peaked around 1.3 GB RSS before
settling near 785 MB — the runtime service needs **2 GB RAM** (1 GB or less
gets OOM-killed before it listens, leaving only connection-refused
healthchecks) and the healthcheck retry window should cover the boot time.

`DISABLE_MEDUSA_ADMIN=true` is required: the Medusa v2.23.2 admin bundler fails
on the upstream optional peer `@medusajs/admin-sdk`, while our own admin app
serves that UI. With the flag the backend build succeeds in ~6s and the Medusa
admin route is simply not mounted.

Platform checklist (Railway or equivalent):

1. Build command `npm ci && DISABLE_MEDUSA_ADMIN=true npm run build --workspace=@indikart/medusa`.
2. Start command `npm run start --workspace=@indikart/medusa` (migrates, then starts).
3. Root directory: repository root (npm workspaces).
4. Health check path `/health`; route the service to port `8080` with `PORT=8080`.
5. Give the service **at least 2 GB RAM**. Medusa v2 peaks around **1.3 GB RSS
   during boot** and settles near 785 MB; a 512 MB–1 GB container (Railway
   Trial) gets OOM-killed before it listens (often with no `Server is ready`
   line, just connection-refused healthchecks), and no code setting can fix
   that. On Railway Hobby set Settings → Resources memory limit to 2 GB and
   make sure the healthcheck retry window covers the migrate + boot time
   (~2 minutes locally against Neon).
6. Attach the managed Postgres and Redis; set `DATABASE_URL`, `REDIS_URL`.
7. Set every backend variable from `doc/ENVIRONMENT.md` → "Medusa backend".
8. Migrations run automatically at start. To apply them manually (or to run a
   specific release step): `npm run db:migrate --workspace=@indikart/medusa`
   (migrations are additive only — never edit an applied migration).
9. `CORS`: `STORE_CORS` = storefront origin, `ADMIN_CORS` = admin origin,
   `AUTH_CORS` = storefront origin (auth runs on the same host).
10. First run on a fresh database: create the first operator, INR region,
    delivery setup and publishable key with `db:bootstrap` (never `db:seed`
    in production — it creates demo data and weak demo passwords):

    ```bash
    BOOTSTRAP_ADMIN_EMAIL=you@indikartz.com \
    BOOTSTRAP_ADMIN_PASSWORD='a-long-password' \
    npm run db:bootstrap --workspace=@indikart/medusa
    ```

    Optional `BOOTSTRAP_ADMIN_ROLE=admin|ops|finance|support` (default `admin`).
    It is safe to re-run: existing rows are reused and an existing login's
    password is never reset. It prints the `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`
    value to put in the storefront build/Worker env; the password is never
    printed or logged.

Railway monorepo note: importing `sanT-0/Indikart` auto-creates services only
for the Next.js apps under `apps/` (those belong on Cloudflare Workers — delete
them from Railway). The backend is not auto-created; add it once as an Empty
Service, rename it `backend`, then Settings → Source → connect the repo, with
the build/start commands above, healthcheck `/health`, and 2 GB memory.

Managed Postgres alternative — Neon: the repo is linked to Neon project
`jolly-block-89910776` (org `org-shiny-field-70117403`, default branch
`production`) through `neon.ts` + `.neon` (`.neon` is gitignored). The branch
credentials live in the gitignored `.secrets/neon.env` (`DATABASE_URL` pooled,
`DATABASE_URL_UNPOOLED` direct); pull them again with
`neon env pull --file .secrets/neon.env`. Never put server secrets in the root
`.env.local` — OpenNext compiles every `.env*` file at the repo root into the
Cloudflare Worker bundle. To run the backend on
Neon instead of Railway Postgres, set `DATABASE_URL` on the Railway backend to
the Neon **unpooled** URL (`DATABASE_URL_UNPOOLED`; the backend is one
long-lived container and migrations/advisory locks prefer a direct session),
keep Railway Redis for `REDIS_URL`, and redeploy — the start script runs
migrations, creating the schema on the empty Neon database. Local dev still
points `packages/medusa/.env` at Docker Postgres unless you change it
yourself; don't run demo seeds against the Neon production branch.

Scheduled jobs run inside the backend process: `dispatch-notifications`
(every 15 min) and `expire-quotations` (hourly). Keep at least one backend
instance running or emails/RFQ expiry stop.

## 4. Next.js apps on Cloudflare Workers

The four apps deploy through OpenNext (`@opennextjs/cloudflare`).

- GitHub Actions: `.github/workflows/deploy-cloudflare.yml` builds and deploys
  all four Workers on every push to `main` (and via `workflow_dispatch`).
- Manual: `npm run cf:build --workspace=@indikart/storefront` then
  `npm run cf:deploy --workspace=@indikart/storefront` (same for admin, vendor,
  supplier).
- Worker names and config: `apps/*/wrangler.jsonc`; secrets and domains are
  described in `doc/CLOUDFLARE_DEPLOY.md`.

Required Worker secrets/vars: `MEDUSA_BACKEND_URL`,
`NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`,
`NEXT_PUBLIC_STORE_URL` (+ `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY` for search).
`NEXT_PUBLIC_*` values are inlined at build time — changing them needs a
redeploy, not just a secret update.

Domains: attach a custom domain per Worker (dashboard or `routes` in
`wrangler.jsonc`), e.g. `indikartz.com` (storefront), `admin.indikartz.com`,
`vendor.indikartz.com`, `supplier.indikartz.com`, `api.indikartz.com` (backend).

## 5. Payments and webhooks

Configure the provider on the **backend** (the apps never hold secret keys).

| Provider | Variables | Webhook URL | Events used |
|---|---|---|---|
| Stripe | `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` (+ `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in the storefront) | `https://api.<domain>/webhooks/payments/stripe` | `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refund.updated`, `refund.updated` |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (+ `NEXT_PUBLIC_RAZORPAY_KEY_ID` in the storefront) | `https://api.<domain>/webhooks/payments/razorpay` | `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed` |

Rules of the road:

- Webhooks are verified by signature over the raw body (Stripe accepts any
  matching `v1` within a 5-minute window, so secrets can rotate).
- Every event is claimed once in `payment_webhook_event` (unique
  `(provider, event_id)`); duplicates return 200 without side effects, failed
  claims are retried by the provider.
- Only captured payments confirm an order; Stripe and Razorpay checkout orders
  defer `order.confirmed` and vendor notifications until capture.
- Razorpay Checkout must run with automatic payment capture enabled (the
  dashboard default) so the verified payment arrives as `payment.captured`; the
  storefront returns from Checkout.js first, and the signed `payment.captured`
  webhook reconciles the same order.
- Refunds settle the ledger only on a `processed` outcome; `pending` leaves the
  refund in `processing`, `failed` marks it failed.

Local webhook testing:

```bash
stripe listen --forward-to localhost:9000/webhooks/payments/stripe
# copy the printed whsec_… into STRIPE_WEBHOOK_SECRET in packages/medusa/.env
```

## 6. Email, search, files

- Email: `RESEND_API_KEY` activates the Resend mailer; `EMAIL_FROM` or
  `EMAIL_SENDER_DOMAIN` sets the sender; without a key the log mailer prints
  messages. Support address default: `indikartzsupport@gmail.com`.
- Search: `MEILISEARCH_HOST` (+ `MEILISEARCH_API_KEY`) enables Meilisearch for
  the storefront and backend indexer; leave unset to fall back to the in-memory
  catalogue filter.
- Files: sensitive documents (KYC, product docs, POs, RFQ attachments) are
  stored inline in Postgres as base64 and served through signed, expiring
  links; `PRIVATE_DOC_SECRET` signs those links. Product images and other
  public uploads go through the Medusa file provider: set `R2_ACCOUNT_ID`,
  `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` to use Cloudflare
  R2 (S3-compatible, region `auto`), and `R2_PUBLIC_URL` if the bucket is
  served from an `r2.dev` or custom domain. Without them the backend keeps
  using the local file provider, which is **not durable across deploys** —
  `GET /admin/settings/integrations` reports which provider is live and which
  variables are missing. R2 has no object ACLs: make the bucket public (or
  attach a domain) so the stored image URLs resolve.

## 7. CI/CD and release order

| Workflow | Trigger | What it does |
|---|---|---|
| `.github/workflows/ci.yml` | push/PR | `npm ci` → tests → typecheck → lint → four Next builds |
| `.github/workflows/deploy-cloudflare.yml` | push to `main`, manual | builds + deploys the four Workers |

Release order when the backend changes:

1. Apply migrations (`npm run db:migrate --workspace=@indikart/medusa`) —
   additive only.
2. Deploy the backend and check `/health` plus `GET /admin/settings/integrations`
   with an admin login (confirms providers/webhooks/services status).
3. Deploy the four Workers (push to `main` or run `cf:deploy` per app).
4. Run the smoke checklist below.

Rollback: Workers roll back from the Cloudflare dashboard (previous
deployment). The backend rolls back by redeploying the previous build; database
rollbacks are **not** automated because migrations are additive — write a new
forward migration instead.

## 8. Post-deploy smoke checklist

- `GET https://api.<domain>/health` → 200.
- Storefront home + one product page load; add to cart and estimate for one
  export destination (landed fees + display currency present).
- Checkout with the offline/manual method completes and `order.confirmed` lands
  in the buyer notification centre.
- Stripe (test mode): place an order, pay, confirm the capture webhook updates
  the payment record and the buyer email is queued.
- Admin `/payments`, `/orders`, `/notifications`, `/settings` render;
  `/settings` shows the expected provider/service badges.
- Vendor portal `/orders` shows the new order and accepts it.
- Supplier portal `/purchase-orders` lists its POs.
- `GET /webhooks/payments/stripe` without a signature → 400 when the signing
  secret is configured (503 if it is not).

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Store API returns 401/403 about the publishable key | `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` missing or stale | Set it on the Worker, rebuild/redeploy, retry |
| Browser CORS error | `STORE_CORS`/`AUTH_CORS` does not include the storefront origin | Update the backend env, restart backend |
| Webhook returns 400 "Invalid webhook signature" | Wrong secret, wrong raw body, clock skew | Re-copy the signing secret; check the provider's clock |
| Duplicate webhook 200 but nothing changed | Event already processed (expected) | Check `payment_webhook_event` for the event id |
| Emails queued but never sent | `RESEND_API_KEY` unset or dispatcher job not running | Set the key; keep a backend instance running (`*/15` job) |
| Search returns no results | Meilisearch not configured or index empty | Set `MEILISEARCH_HOST` and run `npm run search:reindex` |
| Signed document links 404 | `PRIVATE_DOC_SECRET` changed after links were issued | Keep the secret stable; issue new links |
| Backend deploy fails at build | `DISABLE_MEDUSA_ADMIN` not set | Set it to `true` in the build command |
| Backend crash `relation "tax_provider" does not exist` | DB schema empty; migrations not applied | Use the `npm run start` script (runs `db:migrate` first), or run `npm run db:migrate` once against the production `DATABASE_URL` |
| Backend crash `JavaScript heap out of memory` around 409 MB, or healthcheck stays "connection refused" with no `Server is ready` line | Container RAM below ~1 GB; boot peaks near 1.3 GB RSS before settling around 785 MB | Raise service memory to 2 GB (Railway Hobby); the `start` script forces `--max-old-space-size=1536` (appended after any host `NODE_OPTIONS`) |
| Build fails `FATAL ERROR: Reached heap limit` while compiling backend source | Heap cap in the build container (~700 MB) | The `build` script appends `--max-old-space-size=1536` after any host `NODE_OPTIONS`; if it still OOMs, raise the value in the script or the build container memory (a kernel OOM is exit 137 instead of 134) |
| Railway healthcheck fails although the server booted | Server listening on 9000, healthcheck on 8080 | The `start` script defaults the port to 8080 (`${PORT:-8080}`); set `PORT=8080` and target port 8080, or match the target port to `PORT` |

## 10. Before launch

Work through `doc/KNOWN_LIMITATIONS.md` (owner decisions: entity/GSTIN/IEC,
settlement structure, carrier account, email sender domain, hosting accounts)
and `doc/LEGAL_COMPLIANCE.md` (statutory checklist).
