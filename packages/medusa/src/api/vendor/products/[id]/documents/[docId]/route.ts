import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Private product document download, scoped to the owning vendor.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }
  const catalog = req.scope.resolve("catalog_extension") as any
  let doc: any
  try {
    doc = await catalog.retrieveProductDocument(req.params.docId)
  } catch {
    doc = null
  }
  if (!doc || doc.product_id !== req.params.id || doc.vendor_id !== vendorId || !doc.content_base64) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  res.setHeader("content-type", doc.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${String(doc.file_name).replace(/["\\\r\n]/g, "_")}"`)
  res.setHeader("cache-control", "private, no-store")
  res.setHeader("x-content-type-options", "nosniff")
  res.send(Buffer.from(doc.content_base64, "base64"))
}
