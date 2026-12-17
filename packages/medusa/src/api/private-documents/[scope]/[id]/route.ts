import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { verifyPrivateDocToken } from "../../../../lib/private-docs"

// Signed, expiring download for private documents (Phase 7 email links).
// Possession of a valid signature is the capability; no session is required.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const scope = String(req.params.scope ?? "")
  const id = String(req.params.id ?? "")
  if (!verifyPrivateDocToken(scope, id, req.query as any)) {
    res.status(404).json({ message: "Document not found or link expired." })
    return
  }

  let file: { name: string; mime_type: string; content_base64: string } | null = null
  try {
    if (scope === "kyc-document") {
      const service = req.scope.resolve("vendor") as any
      const doc = await service.retrieveVendorKYCDocument(id)
      if (doc.content_base64) {
        file = { name: doc.file_name, mime_type: doc.mime_type, content_base64: doc.content_base64 }
      }
    } else if (scope === "product-document") {
      const service = req.scope.resolve("catalog_extension") as any
      const doc = await service.retrieveProductDocument(id)
      if (doc.content_base64) {
        file = { name: doc.file_name, mime_type: doc.mime_type, content_base64: doc.content_base64 }
      }
    } else if (scope === "po-document") {
      const service = req.scope.resolve("supplier") as any
      const doc = await service.retrieveSupplierPODocument(id)
      if (doc.content_base64) {
        file = { name: doc.original_name, mime_type: doc.mime_type, content_base64: doc.content_base64 }
      }
    } else if (scope === "rfq-attachment") {
      const service = req.scope.resolve("rfq") as any
      const doc = await service.retrieveRfqAttachment(id)
      if (doc.content_base64) {
        file = { name: doc.file_name, mime_type: doc.mime_type, content_base64: doc.content_base64 }
      }
    }
  } catch {
    file = null
  }

  if (!file) {
    res.status(404).json({ message: "Document not found." })
    return
  }
  res.setHeader("content-type", file.mime_type || "application/octet-stream")
  res.setHeader("content-disposition", `attachment; filename="${String(file.name).replace(/"/g, "")}"`)
  res.setHeader("cache-control", "private, no-store")
  res.setHeader("x-content-type-options", "nosniff")
  res.send(Buffer.from(file.content_base64, "base64"))
}
