import { fetchCatalog, type ApiCatalogProduct } from './catalog'
import { exportPriceUsd, products, type Product } from './products'

export type { Product }

function fromApi(p: ApiCatalogProduct): Product {
  const meta = p.metadata ?? {}
  const inr = p.prices.find((x) => x.currency === 'inr')?.amount
  const usd = p.prices.find((x) => x.currency === 'usd')?.amount
  const priceInr = inr ?? 0

  const bundled = products.find((x) => x.handle === p.handle)

  return {
    handle: p.handle,
    title: p.title,
    category: meta.category ?? 'Uncategorized',
    vendor: p.vendor?.company_name ?? 'Indikart',
    origin: meta.origin ?? p.export_compliance?.origin_country ?? 'India',
    description: p.description ?? '',
    story: meta.story ?? p.description ?? '',
    priceInr,
    priceUsd: usd ?? exportPriceUsd(priceInr),
    hsCode: p.export_compliance?.hs_code ?? p.domestic_compliance?.hsn_code ?? '',
    exportable: p.export_compliance?.is_exportable ?? false,
    emoji: meta.emoji ?? bundled?.emoji ?? '📦',
    gradient: meta.gradient ?? bundled?.gradient ?? 'from-stone-100 to-amber-200',
    image: bundled?.image,
    rating: bundled?.rating ?? 4.9,
    reviewCount: bundled?.reviewCount ?? 18,
    variantId: p.variant_id ?? undefined,
  }
}

/** Live catalog from the backend, or the bundled sample catalog if it's unreachable. */
export async function getCatalog(): Promise<Product[]> {
  const live = await fetchCatalog()
  return live && live.length ? live.map(fromApi) : products
}

export async function getProductByHandle(handle: string): Promise<Product | undefined> {
  return (await getCatalog()).find((p) => p.handle === handle)
}
