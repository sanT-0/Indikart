import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { cleanText } from "../../../../../lib/account-rules"
import { parsePrivateDocument } from "../../../../../lib/private-docs"

const MAX_DOCS_PER_PRODUCT = 10

// Vendor uploads a private compliance document (base64, <= 5 MB) for one of
// their own products. Bytes stay in Postgres; downloads go through the
// vendor-scoped GET route or an admin signed link.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id as string | undefined
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { id: req.params.id, vendor: { id: vendorId } },
  })
  if (!data.length) {
    res.status(404).json({ message: "Product not found." })
    return
  }

  const parsed = parsePrivateDocument(req.body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.error })
    return
  }

  const catalog = req.scope.resolve("catalog_extension") as any
  const existing = (await catalog.listProductDocuments({ product_id: req.params.id })) as any[]
  if (existing.length >= MAX_DOCS_PER_PRODUCT) {
    res.status(400).json({
      message: `At most ${MAX_DOCS_PER_PRODUCT} compliance documents can be attached to a product.`,
    })
    return
  }

  const doc = await catalog.createProductDocuments({
    product_id: req.params.id,
    vendor_id: vendorId,
    kind: cleanText((req.body as any)?.kind, 40) ?? "other",
    file_key: "private://product-document",
    file_name: parsed.row.file_name,
    mime_type: parsed.row.mime_type,
    size_bytes: parsed.row.size_bytes,
    content_base64: parsed.row.content_base64,
    is_private: true,
    uploaded_by: vendorId,
  })

  res.status(201).json({
    document: {
      id: doc.id,
      kind: doc.kind,
      file_name: doc.file_name,
      mime_type: doc.mime_type,
      size_bytes: doc.size_bytes,
      created_at: doc.created_at,
    },
  })
}