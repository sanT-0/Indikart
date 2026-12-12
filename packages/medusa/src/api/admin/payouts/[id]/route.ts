import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Operator marks a payout as paid out (RazorpayX integration comes later).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const payoutService = req.scope.resolve("payout") as any
  const id = req.params.id
  const status = String((req.body as any)?.status ?? "")

  if (!["completed", "failed"].includes(status)) {
    res.status(400).json({ message: "Status must be completed or failed." })
    return
  }

  try {
    const payout = await payoutService.updateVendorPayouts({
      id,
      status,
      processed_at: new Date(),
      completed_at: status === "completed" ? new Date() : null,
      failure_reason: status === "failed" ? "Marked failed by operator" : null,
    })
    res.json({ payout })
  } catch {
    res.status(404).json({ message: "Payout not found." })
  }
}
