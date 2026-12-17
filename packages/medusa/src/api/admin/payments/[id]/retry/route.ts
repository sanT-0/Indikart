import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { getPaymentProvider, ProviderNotConfiguredError } from "../../../../../lib/payment-providers"
import { numVal, writeOrderStatus } from "../../../../../lib/business-models"

// Retry a failed payment record by re-issuing a provider intent. The manual
// dev provider re-captures immediately; COD returns to pending; Stripe and
// Razorpay answer 400 until owner credentials exist.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "finance"])
  if (!actor) return

  const ext = req.scope.resolve("order_extension") as any
  const record = (await ext.listPaymentRecords({ id: req.params.id })) as any[]
  if (!record.length) {
    res.status(404).json({ message: "Payment record not found." })
    return
  }
  const row = record[0]
  if (row.status !== "failed") {
    res.status(409).json({ message: `Only failed payments can be retried (status: ${row.status}).` })
    return
  }

  try {
    const driver = getPaymentProvider(row.provider)
    const intent = await driver.createIntent({
      order_id: row.order_id,
      amount: numVal(row.amount),
      currency_code: row.currency_code,
      provider: row.provider,
      metadata: { retry_of: row.id },
    })
    const updated = await ext.updatePaymentRecords({
      id: row.id,
      status: intent.status,
      provider_reference: intent.provider_reference,
      client_secret: intent.client_secret ?? null,
      failure_reason: null,
      captured_at: intent.status === "captured" ? new Date() : null,
      raw_payload: (intent.raw ?? null) as any,
    })
    await writeOrderStatus(req.scope, {
      order_id: row.order_id,
      scope: "payment",
      status: `payment_retry_${intent.status}`,
      note: `Payment retry via ${row.provider} → ${intent.status}`,
      changed_by: actor.email,
    })
    await writeAudit(req, actor, {
      action: "payment.retry",
      entity: "payment_record",
      entity_id: row.id,
      details: { order_id: row.order_id, provider: row.provider, new_status: intent.status },
    })
    res.json({ payment: { ...updated, amount: numVal(updated.amount) } })
  } catch (err: any) {
    if (err instanceof ProviderNotConfiguredError) {
      res.status(400).json({ message: err.message })
      return
    }
    res.status(400).json({ message: err?.message ?? "Payment retry failed." })
  }
}
