import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Minimal Meilisearch client over fetch — the official SDK isn't worth a
// dependency for four endpoints. Everything degrades silently when Meili is
// unreachable so indexing problems can never break checkout flows.
const host = process.env.MEILISEARCH_HOST?.replace(/\/$/, "")
const key = process.env.MEILISEARCH_API_KEY
export const searchEnabled = Boolean(host && key)

export type SearchDoc = {
  id: string
  handle: string
  title: string
  description: string
  category: string
  vendor: string
  origin: string
  price_inr: number
  price_usd: number
}

let settingsDone = false

async function meili(method: string, path: string, body?: unknown): Promise<Response> {
  return fetch(`${host}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function ensureSettings() {
  if (settingsDone) return
  await meili("PUT", "/indexes/products", { primaryKey: "id" })
  await meili("PATCH", "/indexes/products/settings", {
    searchableAttributes: ["title", "vendor", "category", "origin", "description"],
    filterableAttributes: ["category", "status"],
  })
  settingsDone = true
}

/** Index published products by id (fetches the rest from the product module). */
export async function indexProducts(scope: any, productIds: string[]) {
  if (!searchEnabled || !productIds.length) return
  try {
    const query = scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: products } = await query.graph({
      entity: "product",
      fields: [
        "id",
        "handle",
        "title",
        "description",
        "metadata",
        "status",
        "vendor.company_name",
        "variants.prices.amount",
        "variants.prices.currency_code",
      ],
      filters: { id: productIds, status: "published" },
    })

    const docs = (products as any[]).map((p) => {
      const prices = (p.variants?.[0]?.prices ?? []) as any[]
      return {
        id: p.id,
        handle: p.handle,
        title: p.title,
        description: p.description ?? "",
        category: p.metadata?.category ?? "Uncategorized",
        vendor: p.vendor?.company_name ?? "Indikartz",
        origin: p.metadata?.origin ?? "India",
        price_inr: prices.find((x) => x.currency_code === "inr")?.amount ?? 0,
        price_usd: prices.find((x) => x.currency_code === "usd")?.amount ?? 0,
      }
    })
    if (!docs.length) {
      await removeProducts(productIds)
      return
    }

    await ensureSettings()
    const res = await meili("POST", "/indexes/products/documents", docs)
    if (!res.ok) throw new Error(`Meili returned ${res.status}`)
  } catch (error: any) {
    console.warn(`[search] indexing failed: ${error.message}`)
  }
}

export async function removeProducts(productIds: string[]) {
  if (!searchEnabled || !productIds.length) return
  try {
    for (const id of productIds) {
      await meili("DELETE", `/indexes/products/documents/${encodeURIComponent(id)}`)
    }
  } catch (error: any) {
    console.warn(`[search] remove failed: ${error.message}`)
  }
}
