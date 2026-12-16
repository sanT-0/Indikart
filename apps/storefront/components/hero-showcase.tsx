'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Flame,
  Headphones,
  Home,
  Layers,
  Leaf,
  Palette,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Truck,
  X,
} from 'lucide-react'
import { formatInr, formatUsd, type Product } from '@/lib/products'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

const SLIDE_COUNT = 3

const CATEGORY_TILES = [
  { name: 'Handicrafts', icon: Palette },
  { name: 'Textiles', icon: Layers },
  { name: 'Spices & Tea', icon: Leaf },
  { name: 'Ayurveda', icon: Sparkles },
  { name: 'Home', icon: Home },
] as const

export function HeroShowcase({ spotlightProducts }: { spotlightProducts: Product[] }) {
  const [slide, setSlide] = useState(0)
  const [storyOpen, setStoryOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const { currency, t } = useStorefrontPreferences()

  useEffect(() => {
    if (paused || storyOpen) return
    const id = setInterval(() => {
      setSlide((s) => (s + 1) % SLIDE_COUNT)
    }, 7500)
    return () => clearInterval(id)
  }, [paused, storyOpen])

  useEffect(() => {
    if (!storyOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setStoryOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [storyOpen])

  const cardTrio = spotlightProducts.slice(0, 3)

  return (
    <section
      aria-label="Featured showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-border/70"
    >
      {/* Slide 0: Obsidian & Gold 3-Pedestal Luxury Podium */}
      {slide === 0 && (
        <div className="relative bg-obsidian-950 text-ivory-50">
          {/* Ambient golden glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-1/2 h-[540px] w-[540px] -translate-y-1/2 rounded-full gold-ring-gradient blur-2xl"
          />

          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
            <div className="relative z-10 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-saffron-400/35 bg-saffron-400/10 px-4 py-1.5 text-xs font-medium text-saffron-300">
                <Sparkles className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
                <span>Premium Indian Marketplace · Worldwide</span>
              </div>

              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ivory-50 sm:text-5xl lg:text-[3.75rem]">
                Discover the{' '}
                <span className="block bg-gradient-to-r from-saffron-300 via-saffron-400 to-saffron-500 bg-clip-text text-transparent">
                  Best Indian Craft
                </span>
              </h1>

              <p className="mt-4 max-w-lg text-base text-obsidian-200 sm:text-lg">
                Shop authentic. Live richer. Handcrafted heirlooms, handloom silks, and
                single-origin harvests direct from 50+ verified Indian makers.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/products"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-saffron-400 px-7 text-sm font-semibold text-obsidian-950 shadow-gold-sm transition-all hover:-translate-y-0.5 hover:bg-saffron-300"
                >
                  <span>{t('hero.shopNow')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>

                <button
                  type="button"
                  onClick={() => setStoryOpen(true)}
                  className="group inline-flex h-12 items-center gap-3 rounded-full px-3 text-sm font-medium text-ivory-100 transition-colors hover:text-saffron-300"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory-100/35 bg-obsidian-900/70 transition-colors group-hover:border-saffron-400 group-hover:bg-saffron-400/15">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden />
                  </span>
                  <span>{t('hero.watchStory')}</span>
                </button>
              </div>

              <div className="mt-12 grid max-w-xl grid-cols-1 gap-4 border-t border-obsidian-800 pt-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-obsidian-800">
                <TrustPoint
                  icon={<Truck className="h-4 w-4 text-saffron-400" aria-hidden />}
                  title={t('hero.freeShipping')}
                  subtitle="Above ₹999 in India"
                />
                <TrustPoint
                  icon={<ShieldCheck className="h-4 w-4 text-saffron-400" aria-hidden />}
                  title={t('hero.securePayments')}
                  subtitle="UPI, Razorpay & Stripe"
                />
                <TrustPoint
                  icon={<Headphones className="h-4 w-4 text-saffron-400" aria-hidden />}
                  title={t('hero.support')}
                  subtitle="DDP Export Concierge"
                />
              </div>
            </div>

            {/* Right Podium Artwork */}
            <div className="relative lg:col-span-6">
              <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-saffron-400/20 bg-obsidian-950 shadow-2xl">
                <img
                  src="/images/hero-podium.jpg"
                  alt="Brass Nataraja, hand-carved sheesham elephant, and Kashmiri saffron on gold-rimmed obsidian pedestals"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-950/60 via-transparent to-obsidian-950/20"
                />
                <Link
                  href="/products/brass-nataraja-statue"
                  className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-saffron-400/30 bg-obsidian-950/85 px-3.5 py-1.5 text-xs font-medium text-ivory-100 backdrop-blur-md transition-colors hover:border-saffron-400"
                >
                  <span className="h-2 w-2 rounded-full bg-saffron-400" aria-hidden />
                  <span>Featured: Swamimalai Brass &amp; Heritage Trio</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide 1: Champagne Ivory & Gold Editorial (Showcase Panel 2) */}
      {slide === 1 && (
        <div className="relative bg-gradient-to-br from-ivory-100 via-ivory-50 to-ivory-200 text-obsidian-950">
          <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pt-14">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-saffron-500/30 bg-saffron-100 px-4 py-1.5 text-xs font-semibold text-saffron-800">
                  <Flame className="h-3.5 w-3.5 text-saffron-600" aria-hidden />
                  <span>Artisan Direct · Export &amp; Domestic</span>
                </div>

                <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-obsidian-950 sm:text-5xl lg:text-[3.75rem]">
                  Upgrade Your{' '}
                  <span className="block font-serif text-5xl font-bold italic text-saffron-600 sm:text-6xl lg:text-[4.25rem]">
                    Heritage
                  </span>
                </h1>

                <p className="mt-4 max-w-lg text-base text-obsidian-600 sm:text-lg">
                  Museum-grade craftsmanship. Direct maker pricing with automated GST &amp;
                  international customs clearance.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <Link
                    href="/products"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-saffron-400 px-7 text-sm font-semibold text-obsidian-950 shadow-gold-sm transition-all hover:-translate-y-0.5 hover:bg-saffron-500 hover:text-white"
                  >
                    <span>{t('hero.shopNow')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    href="/products?category=Textiles"
                    className="border-b border-obsidian-950/40 pb-0.5 text-sm font-semibold text-obsidian-950 transition-colors hover:border-saffron-600 hover:text-saffron-700"
                  >
                    {t('cats.Textiles')}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-ivory-300 bg-ivory-100 shadow-xl">
                  <img
                    src="/images/hero-ivory.jpg"
                    alt="Kanjivaram silk saree and antique brass diya displayed on an ivory and gold orbital pedestal"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Embedded White Category Pill Dock */}
            <div className="mt-10 grid grid-cols-2 divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white/95 shadow-lg backdrop-blur sm:grid-cols-5 sm:divide-x sm:divide-y-0">
              {CATEGORY_TILES.map(({ name, icon: Icon }) => (
                <Link
                  key={name}
                  href={`/products?category=${encodeURIComponent(name)}`}
                  className="group flex flex-col items-center justify-center gap-2 px-4 py-4 text-center transition-colors hover:bg-ivory-100"
                >
                  <Icon
                    className="h-5 w-5 text-obsidian-700 transition-colors group-hover:text-saffron-600"
                    aria-hidden
                  />
                  <span className="text-xs font-semibold text-obsidian-900">{t(`cats.${name}`)}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Slide 2: Obsidian Angled Showcase Cards (Showcase Panel 3) */}
      {slide === 2 && (
        <div className="relative bg-obsidian-950 text-ivory-50">
          <div
            aria-hidden
            className="pointer-events-none absolute right-0 top-0 h-full w-1/2 gold-ring-gradient opacity-80 blur-2xl"
          />

          <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pt-14">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-saffron-400/35 bg-saffron-400/10 px-4 py-1.5 text-xs font-medium text-saffron-300">
                  <Star className="h-3.5 w-3.5 fill-saffron-400 text-saffron-400" aria-hidden />
                  <span>New Arrivals</span>
                </div>

                <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.5rem]">
                  Shop the{' '}
                  <span className="block text-saffron-400">Heritage Today</span>
                </h1>

                <p className="mt-4 max-w-md text-base text-obsidian-200 sm:text-lg">
                  Timeless Choices. Global Delivery. Certified origin &amp; artisan provenance on
                  every piece.
                </p>

                <div className="mt-8">
                  <Link
                    href="/products"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-saffron-400 px-7 text-sm font-semibold text-obsidian-950 shadow-gold-sm transition-all hover:-translate-y-0.5 hover:bg-saffron-300"
                  >
                    <span>{t('hero.exploreCollection')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </div>

              {/* 3 Angled Showcase Cards */}
              <div className="lg:col-span-7">
                <div className="relative mx-auto grid max-w-2xl grid-cols-3 items-center gap-3 py-4 sm:gap-5">
                  {cardTrio.map((p, idx) => {
                    const tilt =
                      idx === 0
                        ? '-rotate-3 translate-y-2'
                        : idx === 1
                          ? 'z-10 scale-105 border-saffron-400/45 shadow-gold-glow'
                          : 'rotate-3 translate-y-2'
                    return (
                      <Link
                        key={p.handle}
                        href={`/products/${p.handle}`}
                        className={`group flex flex-col overflow-hidden rounded-2xl border border-obsidian-700 bg-obsidian-900/95 p-2.5 transition-all duration-300 hover:rotate-0 hover:scale-105 hover:border-saffron-400 ${tilt}`}
                      >
                        <div className="aspect-square overflow-hidden rounded-xl bg-obsidian-850">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-4xl">
                              {p.emoji}
                            </div>
                          )}
                        </div>
                        <div className="mt-2.5 px-1">
                          <p className="line-clamp-1 text-xs font-semibold text-ivory-50">
                            {p.title}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-saffron-400">
                            {currency === 'INR' ? formatInr(p.priceInr) : formatUsd(p.priceUsd)}
                          </p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Bottom 4-item Obsidian Trust Dock */}
            <div className="mt-10 grid grid-cols-2 gap-3 rounded-2xl border border-obsidian-800 bg-obsidian-900/90 px-5 py-4 backdrop-blur lg:grid-cols-4">
              <DockBadge icon={<Tag className="h-4 w-4 text-saffron-400" />} label="Direct Maker Prices" />
              <DockBadge icon={<Sparkles className="h-4 w-4 text-saffron-400" />} label="Curated Heritage Drops" />
              <DockBadge icon={<Truck className="h-4 w-4 text-saffron-400" />} label="Fast Global Delivery" />
              <DockBadge icon={<ShieldCheck className="h-4 w-4 text-saffron-400" />} label="Verified Indian Store" />
            </div>
          </div>
        </div>
      )}

      {/* Slide Indicator Dots (bottom-right matching showcase) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 mx-auto flex max-w-7xl justify-end px-6 sm:px-8">
        <div
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-saffron-400/25 bg-obsidian-950/80 px-3 py-1.5 backdrop-blur-md"
          role="tablist"
          aria-label="Hero showcase slides"
        >
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={slide === i}
              aria-label={`Show showcase slide ${i + 1}`}
              onClick={() => setSlide(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                slide === i
                  ? 'w-7 bg-saffron-400'
                  : 'w-2 bg-ivory-200/40 hover:bg-ivory-200/80'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Craftsmanship Story Modal */}
      {storyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Indikartz Craftsmanship Story"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-obsidian-950/80 backdrop-blur-sm"
            onClick={() => setStoryOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-saffron-400/30 bg-obsidian-900 p-7 text-ivory-50 shadow-2xl">
            <button
              type="button"
              onClick={() => setStoryOpen(false)}
              aria-label="Close story modal"
              className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-obsidian-700 text-obsidian-200 hover:border-saffron-400 hover:text-ivory-50"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-400/30 bg-saffron-400/10 px-3 py-1 text-xs font-semibold text-saffron-300">
              Indikartz Provenance
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold">
              From Indian Workshops to Doorsteps Worldwide
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-obsidian-200">
              Every piece on Indikartz is sourced directly from verified workshops across Rajasthan,
              Tamil Nadu, West Bengal, Kerala, Gujarat, and Kashmir. Whether you order in India
              with UPI and GST billing or ship globally with duties prepaid and export HS codes
              cleared, authenticity is built into every shipment.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-obsidian-800 bg-obsidian-950/70 p-4 text-center">
              <div>
                <p className="text-lg font-bold text-saffron-400">50+</p>
                <p className="text-[11px] text-obsidian-300">Verified Makers</p>
              </div>
              <div>
                <p className="text-lg font-bold text-saffron-400">20+</p>
                <p className="text-[11px] text-obsidian-300">Countries</p>
              </div>
              <div>
                <p className="text-lg font-bold text-saffron-400">100%</p>
                <p className="text-[11px] text-obsidian-300">GST &amp; IEC Ready</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Link
                href="/products"
                onClick={() => setStoryOpen(false)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 hover:bg-saffron-300"
              >
                <span>Browse Verified Catalog</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function TrustPoint({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
}) {
  return (
    <div className="flex items-center gap-3 sm:px-4 first:sm:pl-0">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-saffron-400/25 bg-obsidian-900">
        {icon}
      </div>
      <div>
        <p className="text-xs font-semibold text-ivory-50">{title}</p>
        <p className="text-[11px] text-obsidian-300">{subtitle}</p>
      </div>
    </div>
  )
}

function DockBadge({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-ivory-100">
      {icon}
      <span>{label}</span>
    </div>
  )
}
