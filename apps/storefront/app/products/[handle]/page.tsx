import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Badge } from '@indikart/ui'
import { AddToCart } from '@/components/add-to-cart'
import { ProductCard } from '@/components/product-card'
import { formatInr, formatUsd, products } from '@/lib/products'
import { getCatalog, getProductByHandle } from '@/lib/live-products'

export const revalidate = 60

export function generateStaticParams() {
  return products.map((p) => ({ handle: p.handle }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>
}): Promise<Metadata> {
  const { handle } = await params
  const product = await getProductByHandle(handle)
  if (!product) return { title: 'Product not found' }
  return { title: product.title, description: product.description }
}

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const product = await getProductByHandle(handle)
  if (!product) notFound()

  const related = (await getCatalog())
    .filter((p) => p.category === product.category && p.handle !== product.handle)
    .slice(0, 4)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="px-2">/</span>
        <Link href="/products" className="hover:text-foreground">
          Products
        </Link>
        <span className="px-2">/</span>
        <Link
          href={`/products?category=${encodeURIComponent(product.category)}`}
          className="hover:text-foreground"
        >
          {product.category}
        </Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div
          className={`flex aspect-square items-center justify-center rounded-3xl bg-gradient-to-br ${product.gradient}`}
        >
          <span className="text-[10rem] leading-none" aria-hidden>
            {product.emoji}
          </span>
        </div>

        <div>
          <Badge variant="secondary">{product.category}</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{product.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            by {product.vendor} · {product.origin}
          </p>

          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-3xl font-bold">{formatInr(product.priceInr)}</span>
            <span className="text-lg text-muted-foreground">≈ {formatUsd(product.priceUsd)}</span>
            <span className="text-xs text-muted-foreground">incl. GST · export price at checkout</span>
          </div>

          <p className="mt-6 text-muted-foreground">{product.description}</p>

          <div className="mt-6">
            <AddToCart product={product} />
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-6 text-sm">
            <Spec label="Origin" value={product.origin} />
            <Spec label="Maker" value={product.vendor} />
            <Spec label="HS code" value={product.hsCode} />
            <Spec label="Export ready" value={product.exportable ? 'Yes — IEC + COO' : 'India only'} />
          </dl>

          <div className="mt-8 rounded-2xl bg-muted/50 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              The story
            </h2>
            <p className="mt-2 text-sm leading-relaxed">{product.story}</p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">More in {product.category}</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.handle} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  )
}
