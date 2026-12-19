import type { MedusaContainer } from "@medusajs/framework/types"
import { expireOverdueQuotations } from "../lib/rfq-service"

// Hourly expiry sweep for overdue quotations and their RFQs.
export default async function expireQuotationsJob(container: MedusaContainer) {
  const scope = container as any
  await expireOverdueQuotations(scope, new Date())
}

export const config = {
  name: "expire-quotations",
  schedule: "0 * * * *",
}
