import PDFDocument from "pdfkit"
import type { DocItem, OrderDoc } from "./order-documents"

const PAGE = { width: 595.28, height: 841.89, margin: 40, bottom: 800 }
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2

function money(minor: number, currency: string): string {
  const code = currency.toLowerCase()
  const symbol = code === "inr" ? "Rs. " : code === "usd" ? "$" : `${code.toUpperCase()} `
  const value = minor / 100
  const formatted = value.toLocaleString(code === "inr" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${symbol}${formatted}`
}

function fmtDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date)
}

function titleOf(doc: OrderDoc): string {
  return doc.kind === "gst" ? "TAX INVOICE" : doc.kind === "commercial" ? "COMMERCIAL INVOICE" : "PACKING LIST"
}

function isDraft(doc: OrderDoc): boolean {
  if (doc.kind === "gst") return !doc.seller.gstin || !doc.seller.state
  if (doc.kind === "commercial") return !doc.seller.iec
  return false
}

type Column = { label: string; width: number; align?: "left" | "right" | "center" }

function table(doc: PDFKit.PDFDocument, y: number, columns: Column[], rows: string[][]): number {
  const drawHead = (top: number) => {
    doc.font("Helvetica-Bold").fontSize(8).fillColor("#374151")
    let x = PAGE.margin
    doc.rect(PAGE.margin, top, CONTENT_WIDTH, 20).fill("#f3f4f6")
    doc.fillColor("#374151")
    for (const col of columns) {
      doc.text(col.label, x + 4, top + 6, { width: col.width - 8, align: col.align ?? "left" })
      x += col.width
    }
    return top + 20
  }

  y = drawHead(y)

  rows.forEach((row, index) => {
    doc.font("Helvetica").fontSize(8)
    const heights = row.map((cell, i) =>
      doc.heightOfString(String(cell ?? ""), { width: columns[i].width - 8 })
    )
    const rowHeight = Math.max(18, ...heights) + 8
    if (y + rowHeight > PAGE.bottom) {
      doc.addPage()
      y = drawHead(PAGE.margin)
    }
    if (index % 2 === 1) doc.rect(PAGE.margin, y, CONTENT_WIDTH, rowHeight).fill("#fafafa")
    doc.fillColor("#111827")
    let x = PAGE.margin
    for (let i = 0; i < columns.length; i++) {
      doc.text(String(row[i] ?? ""), x + 4, y + 5, {
        width: columns[i].width - 8,
        align: columns[i].align ?? "left",
      })
      x += columns[i].width
    }
    y += rowHeight
  })

  doc.moveTo(PAGE.margin, y).lineTo(PAGE.margin + CONTENT_WIDTH, y).strokeColor("#d1d5db").stroke()
  return y
}

function totalsBlock(
  doc: PDFKit.PDFDocument,
  y: number,
  lines: { label: string; value: string; strong?: boolean }[]
): number {
  const x = PAGE.margin + 300
  const width = CONTENT_WIDTH - 300
  for (const line of lines) {
    doc.font(line.strong ? "Helvetica-Bold" : "Helvetica").fontSize(line.strong ? 10 : 9)
    doc.fillColor(line.strong ? "#111827" : "#374151")
    doc.text(line.label, x, y, { width: 150 })
    doc.text(line.value, x + 150, y, { width: width - 150, align: "right" })
    y += line.strong ? 20 : 15
  }
  return y
}

function render(doc: OrderDoc): Promise<Buffer> {
  const pdf = new PDFDocument({ size: "A4", margin: PAGE.margin, bufferPages: true })
  const chunks: Buffer[] = []
  // pdfkit writes asynchronously; wait for 'end' before concatenating.
  const done = new Promise<Buffer>((resolve, reject) => {
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk))
    pdf.on("end", () => resolve(Buffer.concat(chunks)))
    pdf.on("error", reject)
  })

  const draft = isDraft(doc)

  // Seller header
  pdf.font("Helvetica-Bold").fontSize(18).fillColor("#111827").text(doc.seller.name.toUpperCase(), PAGE.margin, 42)
  let sellerLine = 64
  const sellerText = (text: string, bold = false) => {
    pdf.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(8).fillColor("#4b5563")
    pdf.text(text, PAGE.margin, sellerLine, { width: 260 })
    sellerLine += pdf.heightOfString(text, { width: 260 }) + 2
  }
  sellerText(doc.seller.name, true)
  sellerText(doc.seller.address)
  if (doc.seller.gstin) sellerText(`GSTIN: ${doc.seller.gstin}`)
  if (doc.seller.iec) sellerText(`IEC: ${doc.seller.iec}`)
  if (doc.seller.pan) sellerText(`PAN: ${doc.seller.pan}`)

  pdf.font("Helvetica-Bold").fontSize(16).fillColor("#111827").text(titleOf(doc), 320, 42, {
    width: 235,
    align: "right",
  })
  pdf.font("Helvetica").fontSize(8).fillColor("#4b5563")
  pdf.text(`No: ${doc.number}`, 320, 64, { width: 235, align: "right" })
  pdf.text(`Date: ${fmtDate(doc.date)}`, 320, 76, { width: 235, align: "right" })
  pdf.text(`Order: #${doc.displayId}`, 320, 88, { width: 235, align: "right" })
  if (draft) {
    pdf.font("Helvetica-Bold").fontSize(8).fillColor("#b91c1c").text("DRAFT", 320, 104, {
      width: 235,
      align: "right",
    })
  }

  // Buyer / meta
  let y = Math.max(145, sellerLine + 18)
  pdf.font("Helvetica-Bold").fontSize(8).fillColor("#6b7280").text("BILL TO / SHIP TO", PAGE.margin, y)
  y += 13
  pdf.font("Helvetica-Bold").fontSize(9).fillColor("#111827").text(doc.buyer.name, PAGE.margin, y, {
    width: 260,
  })
  y += 12
  pdf.font("Helvetica").fontSize(8).fillColor("#374151").text(doc.buyer.address || "Address not provided", PAGE.margin, y, {
    width: 260,
  })
  const addressHeight = pdf.heightOfString(doc.buyer.address || "Address not provided", { width: 260 })
  y += addressHeight + 2
  pdf.text(`${doc.buyer.state ? `${doc.buyer.state}, ` : ""}${doc.buyer.country}`, PAGE.margin, y, { width: 260 })
  y += 11
  if (doc.buyer.email) pdf.text(doc.buyer.email, PAGE.margin, y, { width: 260 })

  const metaX = 330
  let metaY = y + 13
  const meta: [string, string][] =
    doc.kind === "gst"
      ? [
          ["Place of supply", `${doc.buyer.state || "—"} (${doc.buyer.country})`],
          ["Reverse charge", "No"],
          ["Tax type", doc.intraState ? "CGST + SGST" : "IGST"],
        ]
      : doc.kind === "commercial"
        ? [
            ["Incoterms", process.env.EXPORT_INCOTERMS || "DDP"],
            ["Country of origin", "IN"],
            ["Port of loading", process.env.EXPORT_PORT_OF_LOADING || "—"],
          ]
        : [
            ["Order", `#${doc.displayId}`],
            ["Currency", doc.currency.toUpperCase()],
            ["Packages", String(Math.max(1, doc.items.length))],
          ]
  for (const [label, value] of meta) {
    pdf.font("Helvetica-Bold").fontSize(8).fillColor("#6b7280").text(label, metaX, metaY, { width: 100 })
    pdf.font("Helvetica").fontSize(8).fillColor("#111827").text(value, metaX + 100, metaY, { width: 125 })
    metaY += 14
  }

  // Items table
  y = Math.max(y, metaY) + 18
  const columns: Column[] =
    doc.kind === "packing"
      ? [
          { label: "#", width: 22, align: "center" },
          { label: "Description", width: 205 },
          { label: "HSN", width: 65 },
          { label: "Qty", width: 42, align: "right" },
          { label: "Packages", width: 60, align: "right" },
          { label: "Weight (kg)", width: 61, align: "right" },
          { label: "CBM", width: 60, align: "right" },
        ]
      : doc.kind === "gst"
        ? [
            { label: "#", width: 18, align: "center" },
            { label: "Description", width: 125 },
            { label: "HSN", width: 50 },
            { label: "Qty", width: 28, align: "right" },
            { label: "Rate (incl.)", width: 62, align: "right" },
            { label: "Taxable", width: 68, align: "right" },
            { label: "GST %", width: 36, align: "right" },
            { label: "GST", width: 64, align: "right" },
            { label: "Amount", width: 64, align: "right" },
          ]
        : [
            { label: "#", width: 18, align: "center" },
            { label: "Description", width: 175 },
            { label: "HSN", width: 55 },
            { label: "Qty", width: 30, align: "right" },
            { label: "Unit value", width: 75, align: "right" },
            { label: "Amount", width: 75, align: "right" },
            { label: "Origin", width: 47, align: "center" },
          ]

  const rows = doc.items.map((item, index) => {
    if (doc.kind === "packing") {
      return [
        String(index + 1),
        item.title,
        item.hsn,
        String(item.quantity),
        String(item.quantity),
        "—",
        "—",
      ]
    }
    if (doc.kind === "gst") {
      return [
        String(index + 1),
        item.title,
        item.hsn,
        String(item.quantity),
        money(item.unitPrice, doc.currency),
        money(item.taxable, doc.currency),
        `${item.gstRate}%`,
        money(item.tax, doc.currency),
        money(item.lineTotal, doc.currency),
      ]
    }
    return [
      String(index + 1),
      item.title,
      item.hsn,
      String(item.quantity),
      money(item.quantity ? Math.round(item.lineTotal / item.quantity) : item.unitPrice, doc.currency),
      money(item.lineTotal, doc.currency),
      "IN",
    ]
  })

  y = table(pdf, y, columns, rows) + 14

  if (doc.kind === "gst") {
    const totalTax = doc.totals.tax
    const cgst = Math.round(totalTax / 2)
    const sgst = totalTax - cgst
    y = totalsBlock(pdf, y, [
      { label: "Taxable value", value: money(doc.totals.taxable, doc.currency) },
      doc.intraState
        ? { label: "CGST", value: money(cgst, doc.currency) }
        : { label: "IGST", value: money(totalTax, doc.currency) },
      ...(doc.intraState ? [{ label: "SGST", value: money(sgst, doc.currency) }] : []),
      { label: "Total (incl. GST)", value: money(doc.totals.total, doc.currency), strong: true },
    ])
    pdf.font("Helvetica").fontSize(8).fillColor("#4b5563").text(
      "Prices are inclusive of GST. This is a computer-generated tax invoice.",
      PAGE.margin,
      y + 10,
      { width: CONTENT_WIDTH }
    )
  } else if (doc.kind === "commercial") {
    y = totalsBlock(pdf, y, [
      { label: "Total packages", value: String(Math.max(1, doc.items.length)) },
      { label: "Total invoice value", value: money(doc.totals.total, doc.currency), strong: true },
    ])
    pdf.font("Helvetica").fontSize(8).fillColor("#4b5563").text(
      `We certify that the goods described are of Indian origin and that the values stated are true and correct. Incoterms: ${process.env.EXPORT_INCOTERMS || "DDP"}.`,
      PAGE.margin,
      y + 10,
      { width: CONTENT_WIDTH }
    )
  } else {
    y = totalsBlock(pdf, y, [
      { label: "Total packages", value: String(Math.max(1, doc.items.length)) },
      { label: "Total weight", value: "—" },
      { label: "Total volume", value: "—", strong: true },
    ])
    pdf.font("Helvetica").fontSize(8).fillColor("#4b5563").text(
      "Weight and volume to be completed at dispatch. Package count is provisional.",
      PAGE.margin,
      y + 10,
      { width: CONTENT_WIDTH }
    )
  }

  // Signatures
  const signY = Math.min(PAGE.height - 110, y + 55)
  pdf.moveTo(PAGE.margin, signY).lineTo(PAGE.margin + 180, signY).strokeColor("#9ca3af").stroke()
  pdf.moveTo(PAGE.width - PAGE.margin - 180, signY).lineTo(PAGE.width - PAGE.margin, signY).strokeColor("#9ca3af").stroke()
  pdf.font("Helvetica").fontSize(8).fillColor("#6b7280")
  pdf.text("Authorised signatory", PAGE.margin, signY + 5, { width: 180 })
  pdf.text(doc.kind === "gst" ? "Buyer signature" : `For ${doc.seller.name}`, PAGE.width - PAGE.margin - 180, signY + 5, {
    width: 180,
    align: "right",
  })

  // Page footers
  const range = pdf.bufferedPageRange()
  for (let i = range.start; i < range.start + range.count; i++) {
    pdf.switchToPage(i)
    pdf.font("Helvetica").fontSize(7).fillColor("#9ca3af")
    pdf.text(
      `${doc.seller.name}${doc.seller.email ? ` · ${doc.seller.email}` : ""}${doc.seller.phone ? ` · ${doc.seller.phone}` : ""}`,
      PAGE.margin,
      PAGE.height - 30,
      { width: CONTENT_WIDTH - 60 }
    )
    pdf.text(`Page ${i + 1} of ${range.count}`, PAGE.width - PAGE.margin - 60, PAGE.height - 30, {
      width: 60,
      align: "right",
    })
  }

  pdf.end()

  return done
}

export function invoicePdf(doc: OrderDoc): Promise<Buffer> {
  return render(doc)
}
