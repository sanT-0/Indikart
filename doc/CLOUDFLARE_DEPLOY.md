# Cloudflare Workers deploy

The four Next.js apps deploy to Cloudflare Workers through OpenNext (`@opennextjs/cloudflare`).
`.github/workflows/deploy-cloudflare.yml` builds and deploys all four on every push to `main`
(and on manual `workflow_dispatch`). The Medusa backend still deploys separately (Railway).

Workers:

| App | Worker name | Directory |
|---|---|---|
| Storefront | `indikartz-storefront` | `apps/storefront` |
| Admin | `indikartz-admin` | `apps/admin` |
| Vendor | `indikartz-vendor` | `apps/vendor` |
| Supplier | `indikartz-supplier` | `apps/supplier` |

## GitHub repository secrets

Add these under **Settings → Secrets and variables → Actions → Repository secrets**:

- `CLOUDFLARE_API_TOKEN` — token with Workers Scripts edit permission
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID
- `MEDUSA_BACKEND_URL` — deployed Medusa URL, e.g. `https://api.indikartz.com`
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL` — same URL, baked into the browser bundle
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` — storefront publishable key
- `NEXT_PUBLIC_STORE_URL` — public storefront URL, e.g. `https://indikartz.com`
- `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY` — optional; search falls back when empty

The same values are attached to each Worker as runtime secrets so server-side fetches work.
`NEXT_PUBLIC_*` values are inlined at build time, so changing them needs a redeploy.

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
