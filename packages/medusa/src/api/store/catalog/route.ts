import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Storefront-shaped catalog: joins product + linked vendor + compliance.
// Only public vendor fields leave the backend.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const salesChannelIds = (req as any).publishable_key_context?.sales_channel_ids ?? []

  const filters: Record<string, any> = { status: "published" }
  if (salesChannelIds.length) {
    // query.graph filters linked modules through a nested relation, not a flat id.
    filters.sales_channels = { id: salesChannelIds }
  }

  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "title",
      "description",
      "metadata",
      "thumbnail",
      "variants.id",
      "variants.prices.amount",
      "variants.prices.currency_code",
      "vendor.*",
      "product_export_compliance.*",
      "product_domestic_compliance.*",
    ],
    filters,
  })

  const products = (data as any[]).map((p) => {
    const prices = (p.variants?.[0]?.prices ?? []).map((price: any) => ({
      currency: price.currency_code,
      amount: typeof price.amount === "number" ? price.amount : Number(price.raw_amount?.value ?? 0),
    }))
    const exp = p.product_export_compliance
    const dom = p.product_domestic_compliance

    return {
      id: p.id,
      handle: p.handle,
      title: p.title,
      description: p.description,
      thumbnail: p.thumbnail,
      metadata: p.metadata ?? {},
      variant_id: p.variants?.[0]?.id ?? null,
      prices,
      vendor: p.vendor
        ? { id: p.vendor.id, company_name: p.vendor.company_name, origin: p.vendor.shipping_origin }
        : null,
      export_compliance: exp
        ? { is_exportable: exp.is_exportable, hs_code: exp.hs_code, origin_country: exp.origin_country }
        : null,
      domestic_compliance: dom
        ? { is_domestic: dom.is_domestic, hsn_code: dom.hsn_code, gst_rate: dom.gst_rate }
        : null,
    }
  })

  res.json({ products, count: products.length })
}
