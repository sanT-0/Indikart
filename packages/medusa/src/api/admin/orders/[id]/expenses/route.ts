import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText, normalizeCode } from "../../../../../lib/account-rules"
import {
  bigFields,
  ensureOrderBusinessModel,
  numVal,
  recomputeMerchantFinance,
  writeModelAudit,
} from "../../../../../lib/business-models"

const KINDS = ["supplier_cost", "freight", "handling", "platform_fee", "tax", "duty", "other"]

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "finance"])
  if (!actor) return

  const orderId = req.params.id
  const body = (req.body ?? {}) as Record<string, unknown>
  const ext = req.scope.resolve("order_extension") as any
  const supplierService = req.scope.resolve("supplier") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const { data: orders } = await query.graph({ entity: "order", fields: ["id"], filters: { id: orderId } })
  if (!orders.length) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const kind = String(body.kind ?? "").trim()
  const amount = Math.round(Number(body.amount))
  if (!KINDS.includes(kind)) {
    res.status(400).json({ message: `kind must be one of: ${KINDS.join(", ")}.` })
    return
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    res.status(400).json({ message: "Amount must be a positive integer in minor units." })
    return
  }
  const purchaseOrderId = cleanText(body.purchase_order_id, 80)
  if (purchaseOrderId) {
    const po = await supplierService.retrieveSupplierPurchaseOrder(purchaseOrderId).catch(() => null)
    if (!po || po.order_id !== orderId) {
      res.status(400).json({ message: "Purchase order does not belong to this order." })
      return
    }
  }

  const [finance] = await ext.listOrderFinances({ order_id: orderId })
  const currency = normalizeCode(body.currency_code ?? finance?.currency_code ?? "INR", 3) ?? "INR"
  const incurredAt = body.incurred_at ? new Date(String(body.incurred_at)) : null
  const expense = await ext.createOrderExpenses({
    order_id: orderId,
    purchase_order_id: purchaseOrderId,
    kind,
    ...bigFields("amount", amount),
    currency_code: currency.toLowerCase(),
    description: cleanText(body.description, 500),
    incurred_at: incurredAt && !Number.isNaN(incurredAt.getTime()) ? incurredAt : null,
    created_by: actor.id,
  })

  const model = await ensureOrderBusinessModel(req.scope, orderId)
  let merchantFinance = null
  if (model?.model === "merchant_exporter") {
    merchantFinance = await recomputeMerchantFinance(req.scope, orderId)
  }
  await writeModelAudit(req.scope, actor, {
    action: "order.expense.create",
    order_id: orderId,
    details: { expense_id: expense.id, kind, amount },
  })

  res.status(201).json({
    expense: { ...expense, amount: numVal(expense.amount) },
    merchant_finance: merchantFinance
      ? { gross_margin: numVal(merchantFinance.gross_margin), margin_pct: merchantFinance.margin_pct }
      : null,
  })
}
