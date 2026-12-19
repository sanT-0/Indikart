import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole, writeAudit } from "../../../../../lib/admin"
import { parsePoDocument } from "../../../../../lib/purchase-orders"

const KINDS = ["quote", "invoice", "packing_list", "qc_report", "other"]

// Upload a private document against a supplier PO (base64, <= 5 MB).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const supplierService = req.scope.resolve("supplier") as any
  try {
    await supplierService.retrieveSupplierPurchaseOrder(req.params.id)
  } catch {
    res.status(404).json({ message: "Purchase order not found." })
    return
  }
  const parsed = parsePoDocument(req.body, KINDS)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }
  const doc = await supplierService.createSupplierPODocuments({
    purchase_order_id: req.params.id,
    kind: parsed.row.kind,
    original_name: parsed.row.original_name,
    mime_type: parsed.row.mime_type,
    size_bytes: parsed.row.size_bytes,
    content_base64: parsed.row.content_base64,
    uploaded_by: actor.email,
  })
  await writeAudit(req, actor, {
    action: "supplier_po.document_upload",
    entity: "supplier_purchase_order",
    entity_id: req.params.id,
    details: { document_id: doc.id, kind: doc.kind, original_name: doc.original_name },
  })
  res.status(201).json({
    document: {
      id: doc.id,
      purchase_order_id: doc.purchase_order_id,
      kind: doc.kind,
      original_name: doc.original_name,
      mime_type: doc.mime_type,
      size_bytes: doc.size_bytes,
      uploaded_by: doc.uploaded_by,
      created_at: doc.created_at,
    },
  })
}
