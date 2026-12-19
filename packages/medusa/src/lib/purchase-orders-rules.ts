// Pure supplier purchase-order validators (no framework imports; unit-tested).
export const PO_DOC_MAX_BYTES = 5 * 1024 * 1024
export const PO_DOC_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
])

export type PoItemInput = {
  product_id: string | null
  variant_id: string | null
  description: string
  quantity: number
  unit_code: string
  unit_cost: number
}

export function parsePoItems(
  input: unknown
): { ok: true; items: PoItemInput[] } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, error: "Add at least one purchase order line." }
  if (input.length > 100) return { ok: false, error: "A purchase order can contain at most 100 lines." }
  const items: PoItemInput[] = []
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid purchase order line." }
    const row = raw as Record<string, unknown>
    const description = String(row.description ?? "").trim().slice(0, 300)
    const quantity = Number(row.quantity)
    const unitCost = Number(row.unit_cost)
    if (!description) return { ok: false, error: "Each line needs a description." }
    if (!Number.isFinite(quantity) || quantity <= 0) return { ok: false, error: "Each line needs a positive quantity." }
    if (!Number.isFinite(unitCost) || unitCost < 0 || Math.round(unitCost) !== unitCost) {
      return { ok: false, error: "Unit cost must be a non-negative integer amount in paise." }
    }
    items.push({
      product_id: typeof row.product_id === "string" && row.product_id.trim() ? row.product_id.trim() : null,
      variant_id: typeof row.variant_id === "string" && row.variant_id.trim() ? row.variant_id.trim() : null,
      description,
      quantity,
      unit_code: String(row.unit_code ?? "piece").trim().slice(0, 30) || "piece",
      unit_cost: unitCost,
    })
  }
  return { ok: true, items }
}

export function poTotals(items: PoItemInput[], shippingCost = 0, taxTotal = 0) {
  const subtotal = items.reduce((sum, item) => sum + Math.round(item.unit_cost * item.quantity), 0)
  const shipping = Math.max(0, Math.round(shippingCost || 0))
  const tax = Math.max(0, Math.round(taxTotal || 0))
  return { subtotal, shipping_cost: shipping, tax_total: tax, total: subtotal + shipping + tax }
}

export function parsePoDocument(input: unknown, allowedKinds: string[]) {
  if (!input || typeof input !== "object") return { ok: false as const, error: "Document payload is required." }
  const body = input as Record<string, unknown>
  const kind = String(body.kind ?? "other").trim()
  if (!allowedKinds.includes(kind)) {
    return { ok: false as const, error: `Document kind must be one of: ${allowedKinds.join(", ")}.` }
  }
  const originalName = String(body.original_name ?? "").trim().replace(/[\\/]/g, "_").slice(0, 200)
  if (!originalName) return { ok: false as const, error: "Document file name is required." }
  const mimeType = String(body.mime_type ?? "").trim() || "application/octet-stream"
  if (!PO_DOC_MIME.has(mimeType)) return { ok: false as const, error: `Document type ${mimeType} is not supported.` }
  const rawBase64 = String(body.content_base64 ?? "")
  const base64 = rawBase64.includes(",") ? rawBase64.slice(rawBase64.indexOf(",") + 1) : rawBase64
  if (!base64 || !/^[A-Za-z0-9+/=\s]+$/.test(base64)) {
    return { ok: false as const, error: "Document is not valid base64." }
  }
  const buffer = Buffer.from(base64, "base64")
  if (!buffer.length) return { ok: false as const, error: "Document is empty." }
  if (buffer.length > PO_DOC_MAX_BYTES) return { ok: false as const, error: "Document is larger than 5 MB." }
  return {
    ok: true as const,
    row: {
      kind,
      original_name: originalName,
      mime_type: mimeType,
      size_bytes: buffer.length,
      content_base64: buffer.toString("base64"),
    },
  }
}
