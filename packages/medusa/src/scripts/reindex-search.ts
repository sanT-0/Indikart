import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { indexProducts } from "../lib/search"

// Push every published product into Meilisearch. Run after seeding or when the
// index drifted: `npm run search:reindex` in packages/medusa.
export default async function reindexSearch({ container }: { container: any }) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { status: "published" },
  })
  const ids = (products as any[]).map((p) => p.id)
  await indexProducts(container, ids)
  console.log(`[search] indexed ${ids.length} published products`)
}
