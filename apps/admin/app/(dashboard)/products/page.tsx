import { Badge, Button, Input } from '@indikart/ui'
import { getAdminProducts, type AdminProduct } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { money } from '@/lib/format'

export const metadata = { title: 'Products' }

function amounts(product: AdminProduct, currency: string): number[] {
  return (product.variants ?? [])
    .flatMap((variant) => variant.prices ?? [])
    .filter((p) => p.currency_code === currency)
    .map((p) => Number(p.amount))
}

function price(product: AdminProduct, currency: string): string {
  const list = amounts(product, currency)
  return list.length ? money(Math.min(...list), currency) : '—'
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>
}) {
  await requireArea('products')
  const token = await requireToken()
  const { updated, error } = await searchParams
  const data = await getAdminProducts(token, { limit: 200 })
  const products = (data?.products ?? []).slice().sort((a, b) => {
    // Drafts are the moderation queue, so show them first.
    if (a.status !== b.status) return a.status === 'draft' ? -1 : 1
    return a.title.localeCompare(b.title)
  })
  const pending = products.filter((product) => product.status === 'draft').length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {products.length} products, {pending} awaiting review. Approve, edit prices or stock, or
          reject with a reason the vendor will see.
        </p>
      </div>

      {updated && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Product updated.
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error === '1' ? 'Could not update the product. Please try again.' : error}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Product</th>
              <th className="p-4 font-medium">Vendor</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">INR</th>
              <th className="p-4 text-right font-medium">USD</th>
              <th className="p-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product) => {
              const [inr] = amounts(product, 'inr')
              const [usd] = amounts(product, 'usd')
              const isDraft = product.status === 'draft'
              return (
                <tr key={product.id} className="align-top">
                  <td className="p-4">
                    <p className="font-medium">{product.title}</p>
                    <p className="font-mono text-xs text-muted-foreground">{product.handle}</p>
                  </td>
                  <td className="p-4">{product.vendor?.company_name ?? '—'}</td>
                  <td className="p-4">
                    <Badge variant={isDraft ? 'warning' : 'success'}>{product.status}</Badge>
                  </td>
                  <td className="p-4 text-right">{price(product, 'inr')}</td>
                  <td className="p-4 text-right">{price(product, 'usd')}</td>
                  <td className="p-4">
                    <div className="flex flex-col items-end gap-2">
                      <form action="/api/products/moderate" method="post" className="flex gap-2">
                        <input type="hidden" name="id" value={product.id} />
                        <input type="hidden" name="status" value={isDraft ? 'published' : 'draft'} />
                        <Button type="submit" size="sm" variant={isDraft ? 'success' : 'outline'}>
                          {isDraft ? 'Approve' : 'Unpublish'}
                        </Button>
                      </form>

                      <details className="w-56 text-right">
                        <summary className="cursor-pointer text-xs text-brand-600">Edit price / stock</summary>
                        <form action="/api/products/moderate" method="post" className="mt-2 space-y-2 text-left">
                          <input type="hidden" name="id" value={product.id} />
                          <Input
                            name="price_inr"
                            type="number"
                            min="1"
                            step="0.01"
                            placeholder="India price (₹)"
                            defaultValue={inr ? inr / 100 : undefined}
                            className="h-8 text-xs"
                            aria-label="India price"
                          />
                          <Input
                            name="price_usd"
                            type="number"
                            min="1"
                            step="0.01"
                            placeholder="Export price ($)"
                            defaultValue={usd ? usd / 100 : undefined}
                            className="h-8 text-xs"
                            aria-label="Export price"
                          />
                          <Input
                            name="stock"
                            type="number"
                            min="0"
                            step="1"
                            placeholder="Stock (blank = unchanged)"
                            className="h-8 text-xs"
                            aria-label="Stock"
                          />
                          <Button type="submit" size="sm" variant="outline">
                            Save changes
                          </Button>
                        </form>
                      </details>

                      {isDraft && (
                        <details className="w-56 text-right">
                          <summary className="cursor-pointer text-xs text-red-600">Reject with reason</summary>
                          <form action="/api/products/moderate" method="post" className="mt-2 space-y-2 text-left">
                            <input type="hidden" name="id" value={product.id} />
                            <Input
                              name="reason"
                              placeholder="What must change?"
                              required
                              maxLength={500}
                              className="h-8 text-xs"
                              aria-label="Rejection reason"
                            />
                            <Button type="submit" size="sm" variant="outline">
                              Send to vendor
                            </Button>
                          </form>
                        </details>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted-foreground">
                  No products yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
