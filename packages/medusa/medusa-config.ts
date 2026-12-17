import { defineConfig } from "@medusajs/utils"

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
      authMethodsPerActor: {
        user: ["emailpass"],
        customer: ["emailpass"],
        vendor: ["emailpass"],
        supplier: ["emailpass"],
      },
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
        redis: {
          redisUrl: process.env.REDIS_URL!,
        },
      },
    },
    {
      resolve: "@medusajs/medusa/locking",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/locking-redis",
            id: "locking-redis",
            is_default: true,
            options: { redisUrl: process.env.REDIS_URL! },
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/fulfillment",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/fulfillment-manual",
            id: "manual",
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-local",
            // Default local dir is <project>/static, served at /static.
            options: {},
          },
        ],
      },
    },
    {
      resolve: "./src/modules/vendor",
    },
    {
      resolve: "./src/modules/export-compliance",
      key: "export_compliance",
    },
    {
      resolve: "./src/modules/shipping",
    },
    {
      resolve: "./src/modules/payout",
    },
    {
      resolve: "./src/modules/audit",
      key: "admin_audit",
    },
    {
      resolve: "./src/modules/product-extension",
      key: "product_extension",
    },
    {
      resolve: "./src/modules/buyer",
    },
    {
      resolve: "./src/modules/supplier",
    },
    {
      resolve: "./src/modules/taxonomy",
    },
    {
      resolve: "./src/modules/catalog",
    },
    {
      resolve: "./src/modules/pricing",
    },
    {
      resolve: "./src/modules/order-extension",
      key: "order_extension",
    },
    {
      resolve: "./src/modules/rfq",
      key: "rfq",
    },
    {
      resolve: "./src/modules/support",
      key: "support",
    },
  ],
  featureFlags: {
    tax_inclusive_pricing: true,
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
    path: "/app",
  },
})
