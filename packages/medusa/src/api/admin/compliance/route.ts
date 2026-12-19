import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../lib/admin"
import { cleanText, normalizeCode } from "../../../lib/account-rules"
import { createPrivateDocToken } from "../../../lib/private-docs"

const bool = (value: unknown, fallback = false) => {
  if (value === undefined || value === null || value === "") return fallback
  return value === true || value === "true" || value === "on" || value === "1"
}

const intOrNull = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) throw new RangeError("Lead days must be a whole number of zero or more.")
  return n
}

// Compliance records: product export compliance, admin-verified destination
// eligibility and private product documents.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support", "finance"]))) return

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const catalog = req.scope.resolve("catalog_extension") as any
  const taxonomy = req.scope.resolve("taxonomy") as any

  const { data: productRows } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "status",
      "thumbnail",
      "vendor.id",
      "vendor.company_name",
      "product_export_compliance.*",
      "product_domestic_compliance.*",
    ],
    filters: {},
  })
  const products = (productRows as any[]).slice().sort((a, b) => {
    if (a.status !== b.status) return a.status === "draft" ? -1 : 1
    return String(a.title).localeCompare(String(b.title))
  })
  const ids = products.map((p) => p.id)
  const [availability, documents, countries] = await Promise.all([
    ids.length ? catalog.listProductCountryAvailabilities({ product_id: { $in: ids } }) : [],
    ids.length ? catalog.listProductDocuments({ product_id: { $in: ids } }) : [],
    taxonomy.listTaxonomyCountries({}, { order: { sort_order: "ASC" } }),
  ])
  const countryNames = new Map<string, string>(
    (countries as any[]).map((c) => [String(c.code).toUpperCase(), c.name])
  )

  res.json({
    products: products.map((p) => {
      const exp = p.product_export_compliance
      const dom = p.product_domestic_compliance
      const rows = (availability as any[])
        .filter((r) => r.product_id === p.id)
        .map((r) => ({
          id: r.id,
          country_code: String(r.country_code).toUpperCase(),
          country_name: countryNames.get(String(r.country_code).toUpperCase()) ?? r.country_code,
          is_available: r.is_available !== false,
          restriction_reason: r.restriction_reason,
          lead_days: r.lead_days,
          verification_status: r.verification_status ?? "pending",
          verified_by: r.verified_by ?? null,
          verified_at: r.verified_at ?? null,
          updated_by: r.updated_by ?? null,
        }))
        .sort((a, b) => a.country_code.localeCompare(b.country_code))
      return {
        id: p.id,
        title: p.title,
        handle: p.handle,
        status: p.status,
        thumbnail: p.thumbnail ?? null,
        vendor: p.vendor ? { id: p.vendor.id, company_name: p.vendor.company_name } : null,
        export_compliance: exp
          ? {
              id: exp.id,
              is_exportable: exp.is_exportable !== false,
              hs_code: exp.hs_code,
              origin_country: exp.origin_country,
              requires_license: Boolean(exp.requires_license),
              license_type: exp.license_type ?? null,
              license_number: exp.license_number ?? null,
              license_expiry: exp.license_expiry ?? null,
              restricted_countries: exp.restricted_countries ?? null,
              verified_by: exp.verified_by ?? null,
              verified_at: exp.verified_at ?? null,
            }
          : null,
        domestic_compliance: dom
          ? { hsn_code: dom.hsn_code, gst_rate: dom.gst_rate, is_domestic: dom.is_domestic !== false }
          : null,
        availability: rows,
        pending_countries: rows.filter((r) => r.verification_status !== "verified").length,
        documents: (documents as any[])
          .filter((d) => d.product_id === p.id)
          .map((d) => ({
            id: d.id,
            kind: d.kind,
            file_name: d.file_name,
            mime_type: d.mime_type,
            size_bytes: d.size_bytes,
            uploaded_by: d.uploaded_by,
            created_at: d.created_at,
            has_content: Boolean(d.content_base64),
            signed_download_url: d.content_base64
              ? createPrivateDocToken("product-document", d.id).url
              : null,
          })),
      }
    }),
    countries: (countries as any[])
      .filter((c) => c.is_active && c.is_export_destination)
      .map((c) => ({ code: String(c.code).toUpperCase(), name: c.name })),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const body = (req.body ?? {}) as Record<string, unknown>
  const action = String(body.action ?? "")
  const productId = cleanText(body.product_id, 100)
  if (!productId) {
    res.status(400).json({ message: "product_id is required." })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const catalog = req.scope.resolve("catalog_extension") as any
  const extension = req.scope.resolve("product_extension") as any
  const taxonomy = req.scope.resolve("taxonomy") as any

  const { data: found } = await query.graph({
    entity: "product",
    fields: ["id", "title"],
    filters: { id: productId },
  })
  if (!(found as any[]).length) {
    res.status(404).json({ message: "Product not found." })
    return
  }
  const [exp] = (await extension.listProductExportCompliances({ product_id: productId })) as any[]
  if (!exp) {
    res.status(404).json({ message: "Product compliance record not found." })
    return
  }

  try {
    if (action === "verify_product") {
      const now = new Date()
      await extension.updateProductExportCompliances({
        id: exp.id,
        verified_by: actor.email,
        verified_at: now,
      })
      const rows = (await catalog.listProductCountryAvailabilities({ product_id: productId })) as any[]
      for (const row of rows) {
        await catalog.updateProductCountryAvailabilities({
          id: row.id,
          verification_status: "verified",
          verified_by: actor.email,
          verified_at: now,
          updated_by: actor.email,
        })
      }
      await writeAudit(req, actor, {
        action: "compliance.product.verify",
        entity: "product_export_compliance",
        entity_id: exp.id,
        details: { product_id: productId, verified_countries: rows.length },
      })
      res.json({ ok: true, verified_at: now, verified_countries: rows.length })
      return
    }

    if (action === "set_country") {
      const countryCode = normalizeCode(body.country_code, 2)
      if (!countryCode) {
        res.status(400).json({ message: "Country code is required." })
        return
      }
      const [country] = (await taxonomy.listTaxonomyCountries({ code: countryCode })) as any[]
      if (!country) {
        res.status(400).json({ message: "Unknown destination country." })
        return
      }
      const isAvailable = bool(body.is_available, true)
      const reason = cleanText(body.restriction_reason, 300)
      const leadDays = intOrNull(body.lead_days)
      const now = new Date()
      const [existing] = (await catalog.listProductCountryAvailabilities({
        product_id: productId,
        country_code: countryCode,
      })) as any[]
      const payload = {
        is_available: isAvailable,
        restriction_reason: isAvailable ? null : reason ?? "Not available for this destination",
        lead_days: leadDays,
        verification_status: "verified",
        verified_by: actor.email,
        verified_at: now,
        updated_by: actor.email,
      }
      const saved = existing
        ? await catalog.updateProductCountryAvailabilities({ id: existing.id, ...payload })
        : await catalog.createProductCountryAvailabilities({
            product_id: productId,
            country_code: countryCode,
            ...payload,
          })
      await writeAudit(req, actor, {
        action: `compliance.country.${isAvailable ? "allow" : "block"}`,
        entity: "product_country_availability",
        entity_id: saved.id,
        details: { product_id: productId, country_code: countryCode, before: existing ?? null, after: payload },
      })
      res.json({ ok: true, availability: saved })
      return
    }

    if (action === "update_compliance") {
      const update: Record<string, unknown> = { id: exp.id, verified_by: null, verified_at: null }
      if (body.hs_code !== undefined) {
        const hsCode = String(body.hs_code ?? "").trim()
        if (!/^\d{6,8}$/.test(hsCode)) throw new RangeError("HS code must be 6-8 digits.")
        update.hs_code = hsCode
      }
      if (body.is_exportable !== undefined) update.is_exportable = bool(body.is_exportable, true)
      if (body.requires_license !== undefined) update.requires_license = bool(body.requires_license, false)
      if (body.license_type !== undefined) update.license_type = cleanText(body.license_type, 120)
      if (body.license_number !== undefined) update.license_number = cleanText(body.license_number, 120)
      if (body.license_expiry !== undefined) {
        const raw = String(body.license_expiry ?? "").trim()
        if (!raw) update.license_expiry = null
        else {
          const expiry = new Date(raw)
          if (Number.isNaN(expiry.getTime())) throw new RangeError("License expiry must be a valid date.")
          update.license_expiry = expiry
        }
      }
      if (body.restricted_countries !== undefined) {
        const input = Array.isArray(body.restricted_countries)
          ? body.restricted_countries
          : String(body.restricted_countries ?? "").split(",")
        const codes = Array.from(
          new Set(
            input
              .map((value) => String(value).trim().toUpperCase())
              .filter(Boolean)
          )
        )
        if (codes.some((code) => !/^[A-Z]{2}$/.test(code))) {
          throw new RangeError("Restricted countries must be comma-separated two-letter codes.")
        }
        update.restricted_countries = codes.length ? codes : null
      }
      const saved = await extension.updateProductExportCompliances(update)
      await writeAudit(req, actor, {
        action: "compliance.product.update",
        entity: "product_export_compliance",
        entity_id: exp.id,
        details: { product_id: productId, before: exp, after: update },
      })
      res.json({ ok: true, export_compliance: saved })
      return
    }

    res.status(400).json({ message: "Unknown compliance action." })
  } catch (error: any) {
    res.status(400).json({ message: error?.message ?? "Could not save compliance." })
  }
}
