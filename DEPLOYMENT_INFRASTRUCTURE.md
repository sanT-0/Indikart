# Deployment & Infrastructure

> **Target:** Production-ready, scalable, observable, secure. Cost: ~$300-700/mo at launch.

---

## Infrastructure Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              DNS / CDN                                       │
│  Cloudflare (DNS, WAF, DDoS, Caching)                                       │
│  → bharatbazaar.com, api.bharatbazaar.com, admin.bharatbazaar.com           │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
           ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
           │   VERCEL      │ │   RAILWAY     │ │   CLOUDFLARE  │
           │  (Storefront) │ │  (Medusa API) │ │     R2        │
           │               │ │               │ │  (Assets)     │
           │ • Next.js 14  │ │ • Medusa v2   │ │               │
           │ • Edge Funcs  │ │ • PostgreSQL  │ │ • Product     │
           │ • ISR/SSR     │ │ • Redis       │ │   Images      │
           │ • i18n        │ │ • Meilisearch │ │ • Vendor Docs │
           │ • PWA         │ │ • Workers     │ │ • Invoices    │
           └───────────────┘ └───────────────┘ └───────────────┘
                    │                 │                 │
                    ▼                 ▼                 ▼
           ┌─────────────────────────────────────────────────────────────┐
           │                    MONITORING & LOGGING                     │
           │  Sentry (Errors) + Logtail (Logs) + Better Uptime (Uptime)  │
           └─────────────────────────────────────────────────────────────┘
```

---

## Environment Strategy

| Environment | Purpose | URL | Auto-Deploy | Data |
|-------------|---------|-----|-------------|------|
| **Local** | Development | http://localhost:3000 / :9000 | `npm run dev` | Docker Compose |
| **Preview** | PR Testing | `https://pr-123.bharatbazaar.com` | On PR open | Staging DB (subset) |
| **Staging** | QA, Demos | `https://staging.bharatbazaar.com` | On merge to `staging` | Staging DB (full) |
| **Production** | Live | `https://bharatbazaar.com` | On merge to `main` (manual approve) | Production DB |

---

## Vercel (Storefront) Configuration

### `vercel.json`
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm ci",
  "regions": ["bom1", "sin1", "iad1", "fra1"],  // Mumbai, Singapore, US-East, Frankfurt
  "functions": {
    "app/**/*.ts": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    },
    {
      "source": "/images/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ],
  "rewrites": [
    { "source": "/admin/:path*", "destination": "https://admin.bharatbazaar.com/:path*" },
    { "source": "/api/:path*", "destination": "https://api.bharatbazaar.com/:path*" }
  ],
  "crons": [
    { "path": "/api/cron/fx-rates", "schedule": "0 6 * * *" },
    { "path": "/api/cron/vendor-payouts", "schedule": "0 6 * * 1" }
  ]
}
```

### Environment Variables (Vercel)
```bash
# Storefront
NEXT_PUBLIC_MEDUSA_BACKEND_URL=https://api.bharatbazaar.com
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxx
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
NEXT_PUBLIC_SENTRY_DSN=https://xxx@sentry.io/xxx
NEXT_PUBLIC_CROW_DSN=https://xxx@crowdin.com/xxx

# Server-only (not NEXT_PUBLIC)
MEDUSA_API_TOKEN=xxx
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=xxx
SHIPROCKET_EMAIL=xxx
SHIPROCKET_PASSWORD=xxx
CLICKPOST_API_KEY=xxx
CLICKPOST_API_SECRET=xxx
EASYPOST_API_KEY=xxx
CURRENCYLAYER_API_KEY=xxx
RESEND_API_KEY=xxx
SENTRY_AUTH_TOKEN=xxx
```

### Vercel Edge Config (Feature Flags)
```json
{
  "maintenance_mode": false,
  "cod_enabled": true,
  "express_shipping_enabled": true,
  "vendor_registration_open": true,
  "max_file_upload_mb": 10,
  "supported_currencies": ["USD","EUR","GBP","AED","SGD","AUD","CAD","CHF","JPY","INR"]
}
```

---

## Railway (Medusa Backend) Configuration

### `railway.toml`
```toml
[build]
builder = "nixpacks"
buildCommand = "npm ci && npm run build"

[deploy]
healthcheckPath = "/health"
healthcheckTimeout = 100
restartPolicyType = "on_failure"
restartPolicyMaxRetries = 3

[services.medusa]
command = "npm run start"
replicas = 2
resources = { cpu = "2000", memory = "4096" }

[services.worker]
command = "npm run worker"
replicas = 1
resources = { cpu = "1000", memory = "2048" }

[services.cron]
command = "npm run cron"
replicas = 1
resources = { cpu = "500", memory = "1024" }
```

### Railway Services
| Service | Command | Replicas | Resources | Purpose |
|---------|---------|----------|-----------|---------|
| **medusa** | `npm run start` | 2-4 | 2 vCPU, 4GB | API Server |
| **worker** | `npm run worker` | 1-2 | 1 vCPU, 2GB | Background Jobs (BullMQ) |
| **cron** | `npm run cron` | 1 | 0.5 vCPU, 1GB | Scheduled Tasks |

### Railway Databases
| Database | Plan | Specs | Purpose |
|----------|------|-------|---------|
| **PostgreSQL** | Pro | 4 vCPU, 16GB, 500GB SSD | Primary Data |
| **PostgreSQL Read Replica** | Pro | 2 vCPU, 8GB | Read Queries, Analytics |
| **Redis** | Pro | 2 vCPU, 4GB | Sessions, Cache, BullMQ |
| **Meilisearch** | Custom | 2 vCPU, 8GB, 100GB | Search Engine |

### Environment Variables (Railway)
```bash
# Core
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:5432/medusa?sslmode=require
DATABASE_READ_REPLICA_URL=postgresql://user:pass@host:5432/medusa?sslmode=require
REDIS_URL=redis://user:pass@host:6379
MEILISEARCH_HOST=https://meilisearch.railway.app
MEILISEARCH_API_KEY=xxx
JWT_SECRET=xxx (64 chars)
COOKIE_SECRET=xxx (64 chars)

# CORS
STORE_CORS=https://bharatbazaar.com,https://staging.bharatbazaar.com
ADMIN_CORS=https://admin.bharatbazaar.com,https://staging-admin.bharatbazaar.com
AUTH_CORS=https://bharatbazaar.com,https://staging.bharatbazaar.com

# Plugins
STRIPE_API_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=xxx
RAZORPAYX_KEY_ID=xxx
RAZORPAYX_KEY_SECRET=xxx

SHIPROCKET_EMAIL=xxx
SHIPROCKET_PASSWORD=xxx
CLICKPOST_API_KEY=xxx
CLICKPOST_API_SECRET=xxx

EASYPOST_API_KEY=xxx
CURRENCYLAYER_API_KEY=xxx

RESEND_API_KEY=xxx
SENTRY_DSN=https://xxx@sentry.io/xxx
LOGTAIL_SOURCE_TOKEN=xxx

# Feature Flags
ENABLE_COD=true
ENABLE_EXPRESS_SHIPPING=true
ENABLE_VENDOR_REGISTRATION=true
```

---

## Cloudflare R2 (Asset Storage)

### Bucket Structure
```
bharatbazaar-assets/
├── products/
│   ├── {product_id}/
│   │   ├── original.webp
│   │   ├── 1200x1200.webp
│   │   ├── 800x800.webp
│   │   └── 400x400.webp
├── vendors/
│   ├── {vendor_id}/
│   │   ├── kyc/
│   │   │   ├── gst_cert.pdf
│   │   │   ├── pan_card.pdf
│   │   │   ├── cancelled_cheque.pdf
│   │   │   └── signatory_id.pdf
│   │   └── logo.webp
├── documents/
│   ├── invoices/
│   │   ├── {order_id}_commercial_invoice.pdf
│   │   ├── {order_id}_packing_list.pdf
│   │   └── {order_id}_certificate_of_origin.pdf
│   ├── vendor_payouts/
│   │   └── {vendor_id}_{period}_statement.pdf
│   └── form16a/
│       └── {vendor_id}_{quarter}_form16a.pdf
└── temp/
    └── uploads/ (TTL 24h)
```

### R2 Configuration
```typescript
// R2 Client (S3-compatible)
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
  }
})

// Presigned Upload (Client-side direct upload)
async function getPresignedUploadUrl(key: string, contentType: string, maxSize: number) {
  const command = new PutObjectCommand({
    Bucket: 'bharatbazaar-assets',
    Key: key,
    ContentType: contentType,
    ContentLength: maxSize
  })
  return await getSignedUrl(r2, command, { expiresIn: 3600 }) // 1 hour
}

// Public Access (via Cloudflare CDN)
// https://assets.bharatbazaar.com/products/{id}/1200x1200.webp
```

### Image Optimization Pipeline
```typescript
// On Upload (Vendor Portal / Admin)
async function processProductImage(file: Buffer, productId: string) {
  const sharp = require('sharp')
  
  // 1. Validate
  const metadata = await sharp(file).metadata()
  if (metadata.width > 4000 || metadata.height > 4000) throw new Error('Image too large')
  if (file.length > 10 * 1024 * 1024) throw new Error('File > 10MB')
  
  // 2. Generate variants
  const variants = await Promise.all([
    sharp(file).resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer(),
    sharp(file).resize(800, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
    sharp(file).resize(400, 400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer(),
    sharp(file).webp({ quality: 90 }).toBuffer() // Original optimized
  ])
  
  // 3. Upload to R2
  const baseKey = `products/${productId}`
  await Promise.all([
    r2.send(new PutObjectCommand({ Bucket: 'bharatbazaar-assets', Key: `${baseKey}/original.webp`, Body: variants[3], ContentType: 'image/webp' })),
    r2.send(new PutObjectCommand({ Bucket: 'bharatbazaar-assets', Key: `${baseKey}/1200x1200.webp`, Body: variants[0], ContentType: 'image/webp' })),
    r2.send(new PutObjectCommand({ Bucket: 'bharatbazaar-assets', Key: `${baseKey}/800x800.webp`, Body: variants[1], ContentType: 'image/webp' })),
    r2.send(new PutObjectCommand({ Bucket: 'bharatbazaar-assets', Key: `${baseKey}/400x400.webp`, Body: variants[2], ContentType: 'image/webp' }))
  ])
  
  // 4. Update Product with CDN URLs
  return {
    thumbnail: `https://assets.bharatbazaar.com/${baseKey}/400x400.webp`,
    main: `https://assets.bharatbazaar.com/${baseKey}/800x800.webp`,
    zoom: `https://assets.bharatbazaar.com/${baseKey}/1200x1200.webp`
  }
}
```

---

## CI/CD Pipeline (GitHub Actions)

### `.github/workflows/ci.yml`
```yaml
name: CI

on:
  push:
    branches: [main, staging]
  pull_request:
    branches: [main, staging]

env:
  NODE_VERSION: '20.x'
  TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
  TURBO_TEAM: ${{ secrets.TURBO_TEAM }}

jobs:
  lint-and-typecheck:
    name: Lint & TypeCheck
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'npm' }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck

  test-unit:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'npm' }
      - run: npm ci
      - run: npm run test:unit -- --coverage
      - uses: codecov/codecov-action@v4
        with: { token: ${{ secrets.CODECOV_TOKEN }} }

  test-integration:
    name: Integration Tests
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env: { POSTGRES_PASSWORD: test, POSTGRES_DB: medusa_test }
        ports: [5432:5432]
        options: >-
          --health-cmd="pg_isready -U postgres"
          --health-interval=10s --health-timeout=5s --health-retries=5
      redis:
        image: redis:7-alpine
        ports: [6379:6379]
        options: --health-cmd="redis-cli ping" --health-interval=10s --health-timeout=5s --health-retries=5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'npm' }
      - run: npm ci
      - run: npm run db:migrate
      - run: npm run test:integration

  test-e2e:
    name: E2E Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'npm' }
      - run: npm ci
      - run: npm run build
      - run: npm run test:e2e
        env:
          CYPRESS_BASE_URL: http://localhost:3000
          CYPRESS_API_URL: http://localhost:9000

  build-storefront:
    name: Build Storefront
    runs-on: ubuntu-latest
    needs: [lint-and-typecheck, test-unit]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'npm' }
      - run: npm ci
      - run: npm run build --filter=storefront
      - uses: actions/upload-artifact@v4
        with: { name: storefront-build, path: apps/storefront/.next/, retention-days: 1 }

  build-medusa:
    name: Build Medusa
    runs-on: ubuntu-latest
    needs: [lint-and-typecheck, test-unit]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'npm' }
      - run: npm ci
      - run: npm run build --filter=medusa
      - uses: actions/upload-artifact@v4
        with: { name: medusa-build, path: apps/medusa/dist/, retention-days: 1 }

  deploy-staging:
    name: Deploy Staging
    runs-on: ubuntu-latest
    needs: [build-storefront, build-medusa, test-integration, test-e2e]
    if: github.ref == 'refs/heads/staging'
    environment: staging
    steps:
      - uses: actions/download-artifact@v4
        with: { name: storefront-build, path: apps/storefront/.next/ }
      - uses: actions/download-artifact@v4
        with: { name: medusa-build, path: apps/medusa/dist/ }
      - run: npx vercel deploy --token=${{ secrets.VERCEL_TOKEN }} --scope=${{ secrets.VERCEL_ORG }} --alias=staging.bharatbazaar.com
      - run: railway up --environment staging --service medusa,worker,cron
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}

  deploy-production:
    name: Deploy Production
    runs-on: ubuntu-latest
    needs: [build-storefront, build-medusa, test-integration, test-e2e]
    if: github.ref == 'refs/heads/main'
    environment: production
    steps:
      - uses: actions/download-artifact@v4
        with: { name: storefront-build, path: apps/storefront/.next/ }
      - uses: actions/download-artifact@v4
        with: { name: medusa-build, path: apps/medusa/dist/ }
      - run: npx vercel deploy --prod --token=${{ secrets.VERCEL_TOKEN }} --scope=${{ secrets.VERCEL_ORG }}
      - run: railway up --environment production --service medusa,worker,cron
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
      - run: |
          curl -X POST https://api.sentry.io/api/0/organizations/${{ secrets.SENTRY_ORG }}/releases/ \
            -H "Authorization: Bearer ${{ secrets.SENTRY_AUTH_TOKEN }}" \
            -H "Content-Type: application/json" \
            -d '{"version": "'${{ github.sha }}'", "projects": ["storefront", "medusa"]}'
```

---

## Monitoring & Observability

### Sentry (Error Tracking)
```typescript
// apps/storefront/sentry.client.config.ts
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true
    })
  ],
  beforeSend(event) {
    // Filter out known noise
    if (event.exception?.values?.[0]?.value?.includes('NetworkError')) return null
    if (event.exception?.values?.[0]?.value?.includes('ChunkLoadError')) return null
    return event
  }
})

// apps/medusa/src/middleware/sentry.ts
import * as Sentry from '@sentry/node'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.2,
  profilesSampleRate: 0.1,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Sentry.Integrations.Express({ app: medusaApp }),
    new Sentry.Integrations.Postgres(),
    new Sentry.Integrations.Redis()
  ]
})
```

### Alert Rules (Sentry)
| Alert | Condition | Severity | Notification |
|-------|-----------|----------|--------------|
| **Error Spike** | > 50 errors/5min | Critical | Slack #alerts + PagerDuty |
| **API Latency p95** | > 3s for 5min | High | Slack #alerts |
| **Payment Failure Rate** | > 5% in 15min | Critical | Slack #payments + PagerDuty |
| **Checkout Abandonment** | > 20% in 30min | High | Slack #growth |
| **Vendor Payout Failed** | Any failure | High | Slack #finance |
| **Shipping Label Generation Failed** | > 5 in 10min | High | Slack #operations |

### Logtail (Structured Logging)
```typescript
// Shared Logger
import { createLogger } from '@bharatbazaar/logger'

export const logger = createLogger({
  sourceToken: process.env.LOGTAIL_SOURCE_TOKEN,
  service: 'medusa',
  environment: process.env.NODE_ENV,
  defaultMeta: {
    service: 'medusa',
    version: process.env.APP_VERSION
  }
})

// Usage
logger.info('Order created', { orderId, customerId, amount, currency })
logger.warn('Payment failed', { orderId, error: err.message, provider: 'stripe' })
logger.error('Shipping label generation failed', { orderId, awb, error: err.stack })
```

### Better Uptime (Uptime Monitoring)
| Monitor | URL | Interval | Alert |
|---------|-----|----------|-------|
| **Storefront** | https://bharatbazaar.com | 30s | Slack + SMS |
| **API Health** | https://api.bharatbazaar.com/health | 30s | Slack + SMS |
| **Admin** | https://admin.bharatbazaar.com | 60s | Slack |
| **Stripe Webhook** | https://api.bharatbazaar.com/webhooks/stripe | 60s | Slack |
| **Razorpay Webhook** | https://api.bharatbazaar.com/webhooks/razorpay | 60s | Slack |

---

## Database Management

### Migrations
```bash
# Development
npm run db:migrate          # Run pending migrations
npm run db:migrate:create   # Create new migration (interactive)
npm run db:seed             # Seed demo data

# Production (via Railway CLI)
railway run npm run db:migrate
```

### Backup Strategy
| Backup | Frequency | Retention | Location |
|--------|-----------|-----------|----------|
| **Automated PG Dump** | Daily 2 AM | 30 days | Railway Managed |
| **Point-in-Time Recovery** | Continuous | 7 days | Railway Managed |
| **Manual Pre-Deploy** | Before each prod deploy | 90 days | S3 (R2) |
| **Schema Export** | Weekly | 1 year | GitHub (private repo) |

### Read Replica Usage
```typescript
// Data Source Config
const dataSource = new DataSource({
  // Primary (writes)
  host: process.env.DATABASE_HOST,
  // Read Replica (reads)
  replica: {
    host: process.env.DATABASE_READ_REPLICA_HOST
  }
})

// Usage in Repository
const orders = await orderRepository
  .createQueryBuilder('order')
  .useReplica(true)  // Route to read replica
  .where('order.customer_id = :id', { id })
  .getMany()
```

---

## Security Hardening

### Network
| Layer | Implementation |
|-------|----------------|
| **WAF** | Cloudflare WAF (OWASP Top 10, Rate Limiting, Bot Management) |
| **DDoS** | Cloudflare Unmetered DDoS Protection |
| **TLS** | TLS 1.3 only, HSTS (1 year), Certificate Transparency Monitoring |
| **DNS** | Cloudflare DNSSEC, CAA Records (Let's Encrypt, DigiCert) |

### Application
| Control | Implementation |
|---------|----------------|
| **Auth** | JWT (HttpOnly, Secure, SameSite=Strict), Refresh Token Rotation |
| **RBAC** | Roles: admin, vendor, customer, support, finance |
| **Rate Limiting** | 100 req/min/IP (API), 10 req/min/IP (Auth), 1000 req/min/IP (Static) |
| **CORS** | Strict origins (no wildcards in production) |
| **CSP** | `default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://cdn.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://assets.bharatbazaar.com; font-src 'self' data:; connect-src 'self' https://api.bharatbazaar.com https://api.stripe.com https://api.razorpay.com` |

### Data Protection
| Data | Encryption |
|------|------------|
| **PII (Name, Email, Phone)** | AES-256 at rest (pgcrypto), TLS 1.3 in transit |
| **Bank Details (Vendor)** | Field-level encryption (pgcrypto), Access logging |
| **GSTIN/PAN** | Field-level encryption, Masked in logs/UI |
| **Payment Tokens** | Never stored (Stripe/Razorpay handle) |
| **Secrets** | Railway/Vercel Environment Variables (encrypted at rest) |

---

## Disaster Recovery

### RTO/RPO Targets
| Scenario | RTO | RPO |
|----------|-----|-----|
| **Single Service Down** | 5 min | 0 (Stateless) |
| **Database Primary Down** | 15 min | < 1 min (Replica promotion) |
| **Region Outage** | 60 min | < 5 min (Cross-region backup) |
| **Data Corruption** | 4 hours | 24 hours (Daily backup) |

### Runbook: Database Failover
```bash
# 1. Detect: Primary unreachable (Railway alert + healthcheck failing)
# 2. Promote Replica:
railway database promote-replica --environment production --database medusa-primary

# 3. Update DNS (if needed) - Railway handles connection string
# 4. Verify: Healthcheck passes, writes work
# 5. Notify: Slack #incidents, update status page
# 6. Root Cause: Post-incident review within 48h
```

### Runbook: Security Incident
```bash
# 1. Contain: Revoke compromised keys, rotate secrets
# 2. Assess: Scope (what data accessed?), Logs (Sentry + Logtail)
# 3. Notify: Legal (DPDP 72h), Customers (if PII), Authorities (if required)
# 4. Remediate: Patch vulnerability, Deploy fix
# 5. Review: Post-mortem, Update runbook
```

---

## Cost Optimization

### Current Estimates (Launch Scale: ~500 orders/mo)
| Service | Monthly Cost | Optimization |
|---------|--------------|--------------|
| **Vercel Pro** | $20 + $0.15/GB bandwidth | ISR reduces origin hits |
| **Railway Medusa (2x)** | $120 | Right-size after load test |
| **Railway Worker** | $30 | Scale to 0 when idle (cron) |
| **Railway Cron** | $10 | Minimal |
| **PostgreSQL Primary** | $80 | Resize based on connections |
| **PostgreSQL Replica** | $40 | Can disable initially |
| **Redis** | $25 | Use Upstash (pay-per-request) alternative |
| **Meilisearch** | $50 | Meilisearch Cloud (managed) |
| **Cloudflare R2** | $5-15 | Class A ops ~$0.01/10k |
| **Sentry** | $26 (Team) | Free tier → 5k errors/mo |
| **Logtail** | $10 | 1GB/mo free |
| **Better Uptime** | $10 | 10 monitors free |
| **Resend (Email)** | $20 | 50k emails/mo |
| **Total** | **~$450-550/mo** | |

### Scaling Triggers
| Metric | Threshold | Action |
|--------|-----------|--------|
| **API p95 > 2s** | Sustained 15 min | Scale Medusa replicas +1 |
| **DB CPU > 70%** | Sustained 10 min | Upgrade DB plan |
| **Redis Memory > 80%** | Sustained 5 min | Upgrade Redis / Add replica |
| **Meilisearch Latency > 500ms** | Sustained 10 min | Upgrade Meilisearch |
| **Error Rate > 1%** | Any | Alert → Investigate → Fix |

---

## Secrets Management

### Local Development
```bash
# .env.local (gitignored)
# Copy from .env.example and fill values
cp .env.example .env.local
```

### Production (Railway/Vercel)
- **Never** commit secrets to git
- Use Railway/Vercel dashboard → Environment Variables
- Rotate quarterly: JWT_SECRET, COOKIE_SECRET, API Keys
- Audit: `railway variables --environment production` / `vercel env ls`

### Secret Rotation Checklist
| Secret | Rotation | Last Rotated | Next Due |
|--------|----------|--------------|----------|
| JWT_SECRET | Quarterly | — | — |
| COOKIE_SECRET | Quarterly | — | — |
| Stripe Keys | Annually | — | — |
| Razorpay Keys | Annually | — | — |
| Shiprocket Creds | Quarterly | — | — |
| Database Password | Quarterly | — | — |
| Redis Password | Quarterly | — | — |
| Sentry DSN | On breach | — | — |