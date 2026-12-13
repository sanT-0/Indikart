import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ADMIN_ROLES, requireAdminRole } from "../../../../../lib/admin"
import { loadOrderDocument, type DocRequest } from "../../../../../lib/order-documents"
import { invoicePdf } from "../../../../../lib/invoice-pdf"

const KINDS: DocRequest[] = ["auto", "gst", "commercial", "packing"]

// Order paperwork: GST tax invoice, export commercial invoice, packing list.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ADMIN_ROLES))) return

  const requested = String(req.query.kind ?? "auto") as DocRequest
  if (!KINDS.includes(requested)) {
    res.status(400).json({ message: "kind must be auto, gst, commercial or packing." })
    return
  }

  const document = await loadOrderDocument(req.scope, req.params.id, requested)
  if (!document) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const pdf = await invoicePdf(document)
  res.setHeader("content-type", "application/pdf")
  res.setHeader("content-disposition", `inline; filename="${document.number.replace(/\//g, "-")}.pdf"`)
  res.send(pdf)
}
