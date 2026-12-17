import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAdminRole } from "../../../../../lib/admin"

// Authenticated admin download of a private product compliance document.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support", "finance"]))) return

  const catalog = req.scope.resolve("catalog_extension") as any
  let doc: any
  try {
    doc = await catalog.retrieveProductDocument(req.params.docId)
  } catch {
    doc = null
  }
  if (!doc || !doc.content_base64) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  res.setHeader("content-type", doc.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${String(doc.file_name).replace(/["\\\r\n]/g, "_")}"`)
  res.setHeader("cache-control", "private, no-store")
  res.setHeader("x-content-type-options", "nosniff")
  res.send(Buffer.from(doc.content_base64, "base64"))
}
