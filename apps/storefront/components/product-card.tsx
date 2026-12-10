import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { formatInr, formatUsd, type Product } from '@/lib/products'

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.handle}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-background transition-shadow hover:shadow-lg"
    >
      <div
        className={`relative flex aspect-square items-center justify-center bg-gradient-to-br ${product.gradient}`}
      >
        <span className="text-7xl transition-transform duration-300 group-hover:scale-110" aria-hidden>
          {product.emoji}
        </span>
        <Badge variant="secondary" className="absolute left-3 top-3 bg-white/80 backdrop-blur">
          {product.category}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {product.vendor} · {product.origin}
        </p>
        <h3 className="mt-1 line-clamp-2 font-semibold leading-snug">{product.title}</h3>
        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="text-lg font-bold">{formatInr(product.priceInr)}</span>
          <span className="text-sm text-muted-foreground">≈ {formatUsd(product.priceUsd)}</span>
        </div>
      </div>
    </Link>
  )
}
