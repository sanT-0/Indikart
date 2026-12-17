// Email template registry (Phase 7). Pure module; no framework imports.
// Outbox rows carry their own subject (set by the caller that queued them);
// this registry renders the HTML/text body per template family with a generic
// fallback so an unknown template still produces a sendable, honest email.

export interface RenderedEmail {
  subject: string
  html: string
  text: string
}

const BRAND = "Indikartz"
const SUPPORT = "indikartzsupport@gmail.com"

const esc = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

// Human labels for the payload keys templates commonly receive.
const LABELS: Record<string, string> = {
  order_id: "Order",
  display_id: "Order #",
  number: "Reference",
  amount: "Amount",
  currency: "Currency",
  currency_code: "Currency",
  status: "Status",
  tracking_number: "Tracking number",
  carrier: "Carrier",
  reason: "Reason",
  note: "Note",
  product_title: "Product",
  rfq_number: "RFQ",
  quotation_version: "Quote version",
  supplier_name: "Supplier",
  vendor_id: "Vendor",
  recipient: "Recipient",
}

const payloadRows = (payload: Record<string, unknown> | null): [string, string][] => {
  if (!payload) return []
  return Object.entries(payload)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => [
      LABELS[key] ?? key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      typeof value === "object" ? JSON.stringify(value) : String(value),
    ])
}

const shell = (title: string, rows: [string, string][], extraHtml = "") => {
  const bodyRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px;color:#6b7280;font-size:13px;white-space:nowrap;vertical-align:top">${esc(label)}</td><td style="padding:6px 12px;color:#111827;font-size:13px">${esc(value)}</td></tr>`
    )
    .join("")
  const textRows = rows.map(([label, value]) => `${label}: ${value}`).join("\n")
  return {
    html: `<!DOCTYPE html><html><body style="margin:0;background:#f6f7f9;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f9;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden">
<tr><td style="background:#111827;padding:16px 24px"><span style="color:#ffffff;font-size:16px;font-weight:700;letter-spacing:0.02em">${BRAND}</span></td></tr>
<tr><td style="padding:20px 24px 4px"><h1 style="margin:0;font-size:18px;color:#111827">${esc(title)}</h1></td></tr>
<tr><td style="padding:12px 24px 4px">${extraHtml}<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${bodyRows}</table></td></tr>
<tr><td style="padding:16px 24px 24px"><p style="margin:0;font-size:12px;color:#9ca3af">Questions? Reply to this email or write to ${SUPPORT}.</p></td></tr>
</table></td></tr></table></body></html>`,
    text: `${BRAND} — ${title}\n\n${textRows}\n\nQuestions? Write to ${SUPPORT}.\n`,
  }
}

// Per-template titles + optional intro line. Unknown templates fall through to
// a generic body so nothing is silently dropped.
const TITLES: Record<string, { title: string; intro?: string }> = {
  "buyer.registered": { title: "Welcome to Indikartz", intro: "Your buyer account is ready. You can now browse exports, request quotes and track orders." },
  "order.confirmed": { title: "Your order is confirmed", intro: "We have received your order and payment. You will get an email whenever it ships." },
  "order.dispatched": { title: "Your order has shipped", intro: "Your shipment is on the way. Track it with the details below." },
  "order.delivered": { title: "Your order was delivered", intro: "We hope you love it. A review helps other buyers." },
  "order.refund_processed": { title: "Your refund was processed", intro: "The refund below has been sent back to your original payment method." },
  "order.cancelled": { title: "Your order was cancelled" },
  "payment.confirmed": { title: "Payment confirmed" },
  "payment.failed": { title: "Payment could not be completed", intro: "No money was captured. You can retry payment from your account or contact support." },
  "vendor.kyc_verified": { title: "Your KYC review passed", intro: "Your documents were verified. You can continue with the next onboarding step." },
  "vendor.kyc_rejected": { title: "Your KYC review needs attention", intro: "Please re-upload the flagged documents and we will review them again." },
  "product.approved": { title: "Your product is live", intro: "Your product passed moderation and is now visible in the storefront." },
  "rfq.submitted_buyer": { title: "RFQ received", intro: "We have your request for quotation and will match it with suppliers." },
  "rfq.submitted_vendor": { title: "New RFQ to quote" },
  "rfq.submitted_ops": { title: "New RFQ in the queue" },
  "rfq.quotation_ready": { title: "A quotation is ready for your RFQ", intro: "Review the quote and accept it to convert into an order." },
  "rfq.quotation_rejected": { title: "Quotation decision" },
  "rfq.converted_buyer": { title: "Your quote became an order", intro: "The accepted quotation was converted into an order with frozen terms." },
  "rfq.converted_vendor": { title: "RFQ converted to order" },
  "rfq.converted_ops": { title: "RFQ converted to order" },
  "rfq.expired": { title: "A quotation expired" },
  "rfq.assigned_vendor": { title: "An RFQ was assigned to you" },
}

const VENDOR_ACTION: Record<string, string> = {
  accepted: "was accepted",
  rejected: "was rejected",
}

export function renderTemplate(
  template: string,
  queuedSubject: string | null,
  payload: Record<string, unknown> | null
): RenderedEmail {
  const known = TITLES[template]
  const title = known?.title ?? fallbackTitle(template)
  const rows = payloadRows(payload)
  const intro = known?.intro
  const extraHtml = intro
    ? `<p style="margin:0 0 12px;font-size:13px;color:#374151">${esc(intro)}</p>`
    : ""
  const body = shell(title, rows, extraHtml)
  const subject =
    String(queuedSubject ?? "").trim() ||
    (template.startsWith("order.vendor_")
      ? `Marketplace order update: ${VENDOR_ACTION[template.replace("order.vendor_", "")] ?? "updated"}`
      : `${BRAND}: ${title}`)
  return { subject, html: body.html, text: body.text }
}

function fallbackTitle(template: string): string {
  // supplier.po_dispatched → "Supplier PO dispatched"; order.vendor_accepted → handled above.
  const parts = template.split(".")
  const family = parts[0] === "supplier" ? "Supplier PO" : parts.map((p) => p.replace(/_/g, " ")).join(" ")
  const rest = parts.slice(1).map((p) => p.replace(/_/g, " ")).join(" ")
  return rest ? `${family} ${rest}` : family
}
