import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../lib/admin"
import { getFileStorageStatus } from "../../../../lib/file-storage"
import { getMailer } from "../../../../lib/mailer"
import { listPaymentProviders } from "../../../../lib/payment-providers"
import { listShipmentProviders } from "../../../../lib/shipment-providers"

// Status-only view of configured integrations: never returns secrets or keys.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin"]))) return

  res.json({
    payments: {
      providers: listPaymentProviders(),
      webhooks: [
        {
          provider: "stripe",
          path: "/webhooks/payments/stripe",
          secret_configured: Boolean(String(process.env.STRIPE_WEBHOOK_SECRET ?? "").trim()),
        },
        {
          provider: "razorpay",
          path: "/webhooks/payments/razorpay",
          secret_configured: Boolean(String(process.env.RAZORPAY_WEBHOOK_SECRET ?? "").trim()),
        },
      ],
    },
    shipping: { providers: listShipmentProviders() },
    email: {
      driver: getMailer().name,
      resend_configured: Boolean(String(process.env.RESEND_API_KEY ?? "").trim()),
      support_email: String(process.env.SUPPORT_EMAIL ?? "").trim() || "indikartzsupport@gmail.com",
    },
    services: {
      meilisearch: { configured: Boolean(String(process.env.MEILISEARCH_HOST ?? "").trim()) },
      // Provider in use plus the names of any missing R2 variables (never values).
      r2: getFileStorageStatus(),
      sentry: {
        configured: Boolean(
          String(process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN ?? "").trim()
        ),
      },
    },
  })
}
