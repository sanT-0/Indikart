import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../../../lib/admin"

// Download a private supplier PO document through the admin session.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "finance", "support"]))) return
  const supplierService = req.scope.resolve("supplier") as any
  let doc: any
  try {
    doc = await supplierService.retrieveSupplierPODocument(req.params.docId)
  } catch {
    doc = null
  }
  if (!doc || doc.purchase_order_id !== req.params.id || !doc.content_base64) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  res.setHeader("content-type", doc.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${doc.original_name.replace(/"/g, "")}"`)
  res.send(Buffer.from(doc.content_base64, "base64"))
}
