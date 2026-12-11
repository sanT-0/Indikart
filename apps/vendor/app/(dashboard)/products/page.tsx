import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { money } from '@/lib/format'

export const metadata = { title: 'Products' }

export default async function ProductsPage() {
  const { products } = await requireDashboard()
  const storeUrl = process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <p className="mt-1 text-sm text-muted-foreground">{products.length} products in your catalog.</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Product</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">INR</th>
              <th className="p-4 text-right font-medium">USD</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="p-4 font-medium">{product.title}</td>
                <td className="p-4">
                  <Badge variant={product.status === 'published' ? 'success' : 'warning'}>
                    {product.status}
                  </Badge>
                </td>
                <td className="p-4 text-right">{money(product.price_inr, 'inr')}</td>
                <td className="p-4 text-right">{money(product.price_usd, 'usd')}</td>
                <td className="p-4 text-right">
                  <a
                    href={`${storeUrl}/products/${product.handle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-brand-600 hover:underline"
                  >
                    View
                  </a>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted-foreground">
                  No products linked to this vendor yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
