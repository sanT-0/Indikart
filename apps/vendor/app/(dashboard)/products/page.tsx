import Link from 'next/link'
import { Badge, Button } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'
import { money } from '@/lib/format'
import { DocUpload } from './doc-upload'

export const metadata = { title: 'Products' }

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>
}) {
  const { products } = await requireDashboard()
  const { created } = await searchParams
  const storeUrl = process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.length} products in your catalog.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/products/pricing">Tier pricing</Link>
          </Button>
          <Button asChild>
            <Link href="/products/new">Add product</Link>
          </Button>
        </div>
      </div>

      {created && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          “{created}” was submitted and is awaiting review. It appears in the store once approved.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Product</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 text-right font-medium">INR</th>
              <th className="p-4 text-right font-medium">USD</th>
              <th className="p-4 font-medium">Compliance docs</th>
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
                  {product.status === 'draft' && product.moderation_note && (
                    <p className="mt-2 max-w-64 text-xs text-red-700">
                      Reviewer: {product.moderation_note}
                    </p>
                  )}
                </td>
                <td className="p-4 text-right">{money(product.price_inr, 'inr')}</td>
                <td className="p-4 text-right">{money(product.price_usd, 'usd')}</td>
                <td className="p-4 align-top">
                  {product.documents.length > 0 && (
                    <ul className="mb-2 space-y-1 text-xs">
                      {product.documents.map((doc) => (
                        <li key={doc.id}>
                          <a
                            href={`/api/products/documents?product=${product.id}&doc=${doc.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand-600 hover:underline"
                          >
                            {doc.file_name}
                          </a>{' '}
                          <span className="text-muted-foreground">
                            · {doc.kind.replace(/_/g, ' ')} · {Math.round(doc.size_bytes / 1024)} KB
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <DocUpload productId={product.id} productTitle={product.title} />
                </td>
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
                <td colSpan={6} className="p-6 text-center text-muted-foreground">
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
