import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadOrderDocument } from "../../../../../lib/order-documents"
import { invoicePdf } from "../../../../../lib/invoice-pdf"

// Buyer invoice download: same id + checkout email guard as the order status
// lookup, so the PDF is never public.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const email = String(req.query.email ?? "").trim().toLowerCase()
  if (!email || !email.includes("@")) {
    res.status(400).json({ message: "Email is required." })
    return
  }

  const document = await loadOrderDocument(req.scope, req.params.id, "auto")
  if (!document || document.buyer.email.trim().toLowerCase() !== email) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const pdf = await invoicePdf(document)
  res.setHeader("content-type", "application/pdf")
  res.setHeader("content-disposition", `inline; filename="${document.number.replace(/\//g, "-")}.pdf"`)
  res.send(pdf)
}
