import Link from 'next/link'
import {
  ArrowRight,
  Award,
  Globe,
  Home,
  Layers,
  Leaf,
  Palette,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react'
import { HeroShowcase } from '@/components/hero-showcase'
import { ProductCard } from '@/components/product-card'
import { categories } from '@/lib/products'
import { getCatalog } from '@/lib/live-products'
import { getT } from '@/lib/i18n/server'

export const revalidate = 60

const CATEGORY_ICONS: Record<string, typeof Palette> = {
  Handicrafts: Palette,
  Textiles: Layers,
  'Spices & Tea': Leaf,
  Ayurveda: Sparkles,
  Home: Home,
}

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Handicrafts: 'Lost-wax bronzes & carved sheesham',
  Textiles: 'Kanjivaram silk & Jaipur block prints',
  'Spices & Tea': 'First-flush Darjeeling & saffron',
  Ayurveda: 'Cold-pressed Kerala botanicals',
  Home: 'Hand-thrown Gujarat terracotta',
}

export default async function HomePage() {
  const { t } = await getT()
  const products = await getCatalog()
  const featured = products.slice(0, 4)
  const curated = products.slice(4, 8)
  const spotlight = [
    products.find((p) => p.handle === 'brass-nataraja-statue') ?? products[0],
    products.find((p) => p.handle === 'kanjivaram-silk-saree') ?? products[1],
    products.find((p) => p.handle === 'kashmiri-saffron') ?? products[2],
  ].filter(Boolean)

  return (
    <>
      {/* 1. Interactive 3-Slide Luxury Hero Showcase */}
      <HeroShowcase spotlightProducts={spotlight} />

      {/* 2. Floating Category Dock */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
              Curated Departments
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Shop by craft category
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron-400 transition-colors hover:text-saffron-300"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => {
            const Icon = CATEGORY_ICONS[c] ?? Sparkles
            const match = products.find((x) => x.category === c)
            const count = products.filter((x) => x.category === c).length
            return (
              <Link
                key={c}
                href={`/products?category=${encodeURIComponent(c)}`}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-saffron-400/60 hover:shadow-gold-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-saffron-400/25 bg-saffron-400/10 text-saffron-400 transition-colors group-hover:bg-saffron-400 group-hover:text-obsidian-950">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  {match?.image && (
                    <img
                      src={match.image}
                      alt=""
                      aria-hidden
                      className="h-11 w-11 rounded-xl border border-border object-cover opacity-85 transition-transform duration-300 group-hover:scale-110"
                    />
                  )}
                </div>

                <div className="mt-5">
                  <h3 className="font-display text-base font-bold text-foreground">{t(`cats.${c}`)}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                    {t(`catDesc.${c}`)}
                  </p>
                  <p className="mt-2.5 text-[11px] font-semibold text-saffron-400">
                    {count} {count === 1 ? t('products.piece') : t('products.pieces')} →
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 3. Featured Collection Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
              Handpicked Edition
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Featured this week
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Direct from master artisans with dual India &amp; Global DDP fulfillment.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-saffron-400/60 hover:text-saffron-400"
          >
            <span>{t('home.seeAll', { count: products.length })}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.handle} product={p} />
          ))}
        </div>
      </section>

      {/* 4. Heritage & Artisan Spotlights */}
      <section
        id="heritage"
        className="border-y border-border/80 bg-muted/30 py-16 dark:bg-obsidian-900/40"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">
                Provenance &amp; Craft
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Heirloom editions from Indian workshops
              </h2>
            </div>
            <Link
              href="/products?category=Spices%20%26%20Tea"
              className="text-sm font-semibold text-saffron-400 hover:underline"
            >
              Explore regional harvests →
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {curated.map((p) => (
              <ProductCard key={p.handle} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Dual-Market India + Global Export Showcase Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-saffron-400/25 bg-obsidian-900 p-8 text-ivory-50 shadow-2xl sm:p-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full gold-ring-gradient blur-2xl"
          />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-400/35 bg-saffron-400/10 px-3 py-1 text-xs font-semibold text-saffron-300">
                <Award className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
                <span>{t('home.oneCatalog')}</span>
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-4xl">
                Built for India &amp; the World
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-obsidian-200 sm:text-base">
                Shop seamlessly in INR with UPI, Razorpay, and GST invoices across India — or ship
                to 20+ countries with duties prepaid, HS codes verified, and commercial invoices
                generated automatically.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 shadow-gold-sm hover:bg-saffron-300"
                >
                  <span>{t('home.startShopping')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              <div className="rounded-2xl border border-obsidian-700 bg-obsidian-950/80 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-saffron-400">
                    India Domestic
                  </span>
                  <Truck className="h-4 w-4 text-saffron-400" aria-hidden />
                </div>
                <p className="mt-2 font-display text-lg font-bold">₹ INR · UPI · COD · GST</p>
                <p className="mt-1 text-xs leading-relaxed text-obsidian-300">
                  Free shipping above ₹999, instant UPI &amp; cards, Cash on Delivery, and compliant
                  tax invoices.
                </p>
              </div>

              <div className="rounded-2xl border border-saffron-400/30 bg-obsidian-950/80 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-saffron-400">
                    Global Export
                  </span>
                  <Globe className="h-4 w-4 text-saffron-400" aria-hidden />
                </div>
                <p className="mt-2 font-display text-lg font-bold">$ USD · Stripe · DDP · IEC</p>
                <p className="mt-1 text-xs leading-relaxed text-obsidian-300">
                  Delivered Duty Paid to US, UK, EU, UAE &amp; more with automated customs &amp;
                  COO paperwork.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Metrics */}
        <dl className="mt-8 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-card p-6 sm:grid-cols-4">
          <Metric value="50+" label={t('home.makers')} icon={<Award className="h-4 w-4 text-saffron-400" />} />
          <Metric value="20+" label={t('home.destinations')} icon={<Globe className="h-4 w-4 text-saffron-400" />} />
          <Metric value="100%" label="GST & Customs Handled" icon={<ShieldCheck className="h-4 w-4 text-saffron-400" />} />
          <Metric value="4.9★" label={t('home.rating')} icon={<Sparkles className="h-4 w-4 text-saffron-400" />} />
        </dl>
      </section>
    </>
  )
}

function Metric({
  value,
  label,
  icon,
}: {
  value: string
  label: string
  icon: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-saffron-400/25 bg-saffron-400/10">
        {icon}
      </div>
      <div>
        <dd className="font-display text-xl font-extrabold text-foreground">{value}</dd>
        <dt className="text-xs text-muted-foreground">{label}</dt>
      </div>
    </div>
  )
}
