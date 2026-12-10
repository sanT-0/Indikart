import Link from 'next/link'
import { Search, ShoppingBag } from 'lucide-react'
import { categories } from '@/lib/products'

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-1.5 text-xl font-bold tracking-tight">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-saffron-500" aria-hidden />
          Indikart
        </Link>

        <nav className="ml-4 hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link href="/products" className="transition-colors hover:text-foreground">
            Shop all
          </Link>
          {categories.slice(0, 3).map((c) => (
            <Link
              key={c}
              href={`/products?category=${encodeURIComponent(c)}`}
              className="transition-colors hover:text-foreground"
            >
              {c}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <label className="relative hidden sm:block">
            <span className="sr-only">Search products</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              placeholder="Search"
              className="h-9 w-40 rounded-full border border-input bg-muted/50 pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:bg-background lg:w-56"
            />
          </label>
          <button
            type="button"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-input text-foreground transition-colors hover:bg-accent"
            aria-label="Cart"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden />
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] font-semibold text-white">
              0
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
