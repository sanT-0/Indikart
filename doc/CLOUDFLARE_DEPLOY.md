# Cloudflare Workers deploy

The four Next.js apps deploy to Cloudflare Workers through OpenNext (`@opennextjs/cloudflare`).
The Medusa backend still deploys separately (Railway or another Node host).

## CI/CD flow

1. Every push and pull request runs `.github/workflows/ci.yml`: `npm ci` →
   tests → typecheck → lint → all four Next builds.
2. Every push to `main` (or manual `workflow_dispatch`) runs
   `.github/workflows/deploy-cloudflare.yml`: a **quality** job repeats tests,
   typecheck and lint, and the four deploy jobs only start after it passes.
   The deploy matrix builds each Worker with `cf:build` and uploads it with
   `wrangler deploy` (`fail-fast: false`, so one app failing does not hide the
   others).
3. `NEXT_PUBLIC_*` values are baked into the Worker at build time. Change the
   repository secret and redeploy; changing only the Worker secret later does
   not update the browser bundle.

The first deploy needs the repository secrets below. Add them under
**Settings → Secrets and variables → Actions → Repository secrets**; never
commit them or put server secrets in a root `.env*` file (OpenNext compiles
those into the Worker bundle).

Workers:

| App | Worker name | Directory |
|---|---|---|
| Storefront | `indikartz-storefront` | `apps/storefront` |
| Admin | `indikartz-admin` | `apps/admin` |
| Vendor | `indikartz-vendor` | `apps/vendor` |
| Supplier | `indikartz-supplier` | `apps/supplier` |

## GitHub repository secrets

Add these under **Settings → Secrets and variables → Actions → Repository secrets**:

- `CLOUDFLARE_API_TOKEN` — API token created from the **Edit Cloudflare Workers** template (Account → Workers Scripts → Edit)
- `CLOUDFLARE_ACCOUNT_ID` — account ID from the Cloudflare dashboard (Workers & Pages overview)
- `MEDUSA_BACKEND_URL` — deployed Medusa URL, e.g. `https://api.indikartz.com`
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL` — same URL, baked into the browser bundle
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` — storefront publishable key
- `NEXT_PUBLIC_STORE_URL` — public storefront URL, e.g. `https://indikartz.com`
- `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY` — optional; search falls back when empty
- Optional storefront additions: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`,
  `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `NEXT_PUBLIC_SENTRY_DSN` (public keys; without
  them that payment option or error reporting stays hidden)

Required check: the workflow refuses to deploy if any required secret is
missing. Set `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` from `npm run db:bootstrap`
(never from the demo seed) and point both backend URL secrets at the public
HTTPS backend, not `localhost`.

The same values are attached to each Worker as runtime secrets so server-side fetches work.
`NEXT_PUBLIC_*` values are inlined at build time, so changing them needs a redeploy.
Optional secrets (`MEILISEARCH_HOST`, `MEILISEARCH_API_KEY`) are only uploaded when
both are set; leaving them unset no longer fails the deploy step.

## Manual commands

Run from the repo root with Cloudflare credentials in the environment
(`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) and app env vars loaded:

```bash
npm run cf:build --workspace=@indikart/storefront
npm run cf:deploy --workspace=@indikart/storefront
```

Or from an app directory: `npm run cf:build` / `npm run cf:deploy`.
Local preview: `npx opennextjs-cloudflare build && npx opennextjs-cloudflare preview` inside the app.

Custom domains are attached per Worker in the Cloudflare dashboard or via `routes` in the app's
`wrangler.jsonc`.

## Cloudflare Workers Builds (dashboard Git integration)

Connecting the repository under **Workers & Pages → Create → Connect to Git** runs
Cloudflare's own build system. It is an alternative to GitHub Actions, not an addition —
disable one of them to avoid duplicate/failed builds.

Use one Worker project per app. In the Worker's **Settings → Build**, set:

| App | Build command | Deploy command |
|---|---|---|
| Storefront | `npm run cf:build --workspace=@indikart/storefront` | `npx wrangler deploy --config apps/storefront/wrangler.jsonc` |
| Admin | `npm run cf:build --workspace=@indikart/admin` | `npx wrangler deploy --config apps/admin/wrangler.jsonc` |
| Vendor | `npm run cf:build --workspace=@indikart/vendor` | `npx wrangler deploy --config apps/vendor/wrangler.jsonc` |
| Supplier | `npm run cf:build --workspace=@indikart/supplier` | `npx wrangler deploy --config apps/supplier/wrangler.jsonc` |

Keep the root directory at the repository root (npm workspaces), and add the public
`NEXT_PUBLIC_*` build variables in the Worker's build settings. Do **not** use the
repo-wide `npm run build` here: it also builds the Medusa backend, which is not a
Worker and fails on the upstream optional peer `@medusajs/admin-sdk`
(`MISSING_EXPORT defineRouteConfig`). The backend build needs
`DISABLE_MEDUSA_ADMIN=true` on its Node host; it must not run on Cloudflare.

If you use the GitHub Actions workflow above, go to the Worker's build settings and
disconnect the Git integration so Cloudflare does not rebuild the same push.
