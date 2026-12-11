import Link from 'next/link'
import { Badge, Button } from '@indikart/ui'
import { ProductCard } from '@/components/product-card'
import { categories } from '@/lib/products'
import { getCatalog } from '@/lib/live-products'

export const revalidate = 60

export default async function HomePage() {
  const products = await getCatalog()
  const featured = products.slice(0, 4)

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <Badge variant="warning" className="mb-4">
              Made in India · Shipped worldwide
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Authentic Indian products,{' '}
              <span className="bg-gradient-to-r from-brand-600 to-saffron-500 bg-clip-text text-transparent">
                straight from the maker
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              Handicrafts, handloom textiles, single-origin spices and Ayurveda from verified
              artisans. Pay in ₹ at home, or in $ with export paperwork handled for you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="xl" asChild>
                <Link href="/products">Shop all products</Link>
              </Button>
              <Button size="xl" variant="outline" asChild>
                <Link href="#categories">Browse categories</Link>
              </Button>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6">
              <Stat label="Verified makers" value="50+" />
              <Stat label="Countries shipped" value="20+" />
              <Stat label="Export paperwork" value="Handled" />
            </dl>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {products.slice(0, 4).map((p, i) => (
              <div
                key={p.handle}
                className={`flex aspect-square items-center justify-center rounded-3xl bg-gradient-to-br ${p.gradient} ${
                  i % 2 === 0 ? 'translate-y-4' : ''
                }`}
              >
                <span className="text-6xl" aria-hidden>
                  {p.emoji}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-6 text-center text-sm sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            ['🚚', 'Free India shipping over ₹999'],
            ['🌍', 'DDP shipping to 20+ countries'],
            ['🧾', 'GST & export invoices'],
            ['🔒', 'Secure UPI, cards & Stripe'],
          ].map(([icon, text]) => (
            <div key={text} className="flex items-center justify-center gap-2 text-muted-foreground">
              <span aria-hidden>{icon}</span>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Shop by category</h2>
          <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => {
            const p = products.find((x) => x.category === c)
            return (
              <Link
                key={c}
                href={`/products?category=${encodeURIComponent(c)}`}
                className={`group flex aspect-[4/3] flex-col items-center justify-center rounded-2xl bg-gradient-to-br ${
                  p?.gradient ?? 'from-gray-100 to-gray-200'
                } p-4 text-center transition-transform hover:-translate-y-1`}
              >
                <span className="text-4xl transition-transform group-hover:scale-110" aria-hidden>
                  {p?.emoji ?? '🛍️'}
                </span>
                <span className="mt-2 text-sm font-semibold">{c}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Featured this week</h2>
            <p className="mt-1 text-sm text-muted-foreground">Handpicked pieces from verified artisans.</p>
          </div>
          <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline">
            See all
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.handle} product={p} />
          ))}
        </div>
      </section>

      {/* Dual market banner */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-3xl bg-brand-600 p-8 text-white sm:grid-cols-2 sm:p-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Built for two markets</h2>
            <p className="mt-3 max-w-md text-white/80">
              One catalog. Choose India delivery with UPI and GST invoices, or export delivery with
              duties prepaid and customs documents generated automatically.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 self-center text-sm">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="font-semibold">🇮🇳 India</p>
              <p className="mt-1 text-white/70">INR · UPI · COD · GST</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="font-semibold">🌍 Global</p>
              <p className="mt-1 text-white/70">USD · Stripe · DDP · IEC</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-bold">{value}</dd>
    </div>
  )
}
