import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { uploadFilesWorkflow } from "@medusajs/medusa/core-flows"

const MAX_BYTES = 4 * 1024 * 1024
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]

// Vendor image upload (product thumbnails). Stores through the configured file
// provider; the local provider serves files from /static.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const vendorId = (req as any).auth_context?.actor_id
  if (!vendorId) {
    res.status(401).json({ message: "Not authenticated as a vendor." })
    return
  }

  const { filename, mimeType, content } = req.body as {
    filename?: string
    mimeType?: string
    content?: string
  }

  const safeName = String(filename ?? "")
    .split(/[\\/]/)
    .pop()!
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .slice(0, 120)

  if (!safeName || !mimeType || !content) {
    res.status(400).json({ message: "Filename, mime type and content are required." })
    return
  }
  if (!ALLOWED_MIME.includes(mimeType)) {
    res.status(400).json({ message: "Only JPEG, PNG, WebP, AVIF or GIF images are allowed." })
    return
  }
  const bytes = Buffer.from(content, "base64")
  if (!bytes.length || bytes.length > MAX_BYTES) {
    res.status(400).json({ message: "Image must be smaller than 4 MB." })
    return
  }

  const { result } = await uploadFilesWorkflow(req.scope).run({
    input: {
      files: [{ filename: safeName, mimeType, content, access: "public" }],
    },
  })

  res.status(201).json({ file: result[0] })
}
