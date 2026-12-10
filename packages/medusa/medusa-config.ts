import { defineConfig } from "@medusajs/medusa"
import VendorModule from "./src/modules/vendor"
import ExportComplianceModule from "./src/modules/export-compliance"
import ShippingModule from "./src/modules/shipping"
import PayoutModule from "./src/modules/payout"
import ProductExtensionModule from "./src/modules/product-extension"

export default defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL!,
    redisUrl: process.env.REDIS_URL!,
    workerMode: process.env.MEDUSA_WORKER_MODE === "worker" ? "worker" : "shared",
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET!,
      cookieSecret: process.env.COOKIE_SECRET!,
    },
  },
  modules: [
    {
      resolve: "@medusajs/medusa/cache-redis",
      options: {
        redisUrl: process.env.REDIS_URL!,
      },
    },
    {
      resolve: "@medusajs/medusa/event-bus-redis",
      options: {
        redisUrl: process.env.REDIS_URL!,
      },
    },
    {
      resolve: "@medusajs/medusa/workflow-engine-redis",
      options: {
        redisUrl: process.env.REDIS_URL!,
      },
    },
    {
      resolve: "@medusajs/medusa/file",
      options: {
        provider: "local",
        uploadDir: "uploads",
      },
    },
    {
      resolve: "@medusajs/medusa/search-meilisearch",
      options: {
        config: {
          host: process.env.MEILISEARCH_HOST!,
          apiKey: process.env.MEILISEARCH_API_KEY!,
        },
        settings: {
          products: {
            searchableAttributes: ["title", "description", "handle", "vendor.name", "category.name"],
            filterableAttributes: ["vendor_id", "category_id", "is_exportable", "is_domestic", "hs_code"],
            sortableAttributes: ["created_at", "updated_at"],
            rankingRules: [
              "words",
              "typo",
              "proximity",
              "attribute",
              "sort",
              "exactness",
            ],
          },
        },
      },
    },
    VendorModule,
    ExportComplianceModule,
    ShippingModule,
    PayoutModule,
    ProductExtensionModule,
  ],
  featureFlags: {
    tax_inclusive_pricing: true,
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
    path: "/app",
  },
})
