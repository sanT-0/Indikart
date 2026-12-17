import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Private supplier PO document download, scoped to the PO's supplier.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const supplierId = (req as any).auth_context?.actor_id as string | undefined
  if (!supplierId) {
    res.status(401).json({ message: "Not authenticated as a supplier." })
    return
  }
  const supplierService = req.scope.resolve("supplier") as any
  let po: any
  try {
    po = await supplierService.retrieveSupplierPurchaseOrder(req.params.id)
  } catch {
    po = null
  }
  if (!po || po.supplier_id !== supplierId) {
    res.status(404).json({ message: "Purchase order not found." })
    return
  }
  let doc: any
  try {
    doc = await supplierService.retrieveSupplierPODocument(req.params.docId)
  } catch {
    doc = null
  }
  if (!doc || doc.purchase_order_id !== po.id || !doc.content_base64) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  res.setHeader("content-type", doc.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${doc.original_name.replace(/"/g, "")}"`)
  res.send(Buffer.from(doc.content_base64, "base64"))
}
