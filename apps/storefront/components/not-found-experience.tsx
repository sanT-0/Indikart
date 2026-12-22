'use client'

import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  ArrowUpRight,
  Home,
  Layers,
  Leaf,
  Palette,
  Search,
  Sparkles,
} from 'lucide-react'
import type { Product } from '@/lib/products'
import { filterProductSuggestions } from '@/lib/not-found'
import { ProductCard } from '@/components/product-card'
import { NotFoundTroll } from '@/components/not-found-troll'
import styles from './not-found.module.css'

export type NotFoundLabels = {
  tag: string
  title: string
  body: string
  searchPlaceholder: string
  searchCta: string
  tapHint: string
  bubble1: string
  bubble2: string
  bubble3: string
  birdAria: string
  mushroomAria: string
  critterAria: string
  home: string
  hint: string
  featuredTitle: string
  featuredSub: string
  viewAll: string
  noResults: string
}

export type NotFoundRoute = { label: string; href: string }

const ROUTE_ICONS = [Palette, Layers, Leaf]

export function NotFoundExperience({
  labels,
  featured,
  suggestions,
  routes,
}: {
  labels: NotFoundLabels
  featured: Product[]
  suggestions: Product[]
  routes: NotFoundRoute[]
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const matches = useMemo(
    () => filterProductSuggestions(suggestions, query, 5),
    [suggestions, query]
  )
  const bubbles = [labels.bubble1, labels.bubble2, labels.bubble3]

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!trimmed) return
    router.push(`/products?q=${encodeURIComponent(trimmed)}`)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') setQuery('')
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-obsidian-950 text-ivory-50">
        <div aria-hidden className={`pointer-events-none absolute inset-0 ${styles.grid}`} />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-0 h-[360px] w-[360px] rounded-full bg-saffron-400/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 bottom-0 h-[420px] w-[420px] rounded-full bg-saffron-500/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-14 lg:px-8 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="order-2 text-center lg:order-1 lg:col-span-7 lg:text-start">
              <span className="inline-flex items-center gap-2 rounded-full border border-saffron-400/35 bg-saffron-400/10 px-4 py-1.5 text-xs font-medium text-saffron-300">
                <span className="h-1.5 w-1.5 rounded-full bg-saffron-400" aria-hidden />
                {labels.tag}
              </span>

              <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ivory-50 sm:text-4xl lg:text-[2.9rem]">
                {labels.title}
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-obsidian-200 sm:text-base lg:mx-0">
                {labels.body}
              </p>

              <div className="relative mx-auto mt-7 max-w-xl lg:mx-0">
                <form
                  role="search"
                  onSubmit={onSubmit}
                  className="flex items-center gap-2 rounded-full border border-white/15 bg-obsidian-900/85 p-1.5 pl-5 shadow-[0_18px_44px_-16px_rgba(0,0,0,0.8)] backdrop-blur transition-colors focus-within:border-saffron-400/70"
                >
                  <Search className="h-4 w-4 shrink-0 text-obsidian-300" aria-hidden />
                  <label htmlFor="nf-search" className="sr-only">
                    {labels.searchPlaceholder}
                  </label>
                  <input
                    id="nf-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder={labels.searchPlaceholder}
                    autoComplete="off"
                    className="h-11 min-w-0 flex-1 bg-transparent text-[13px] text-ivory-50 outline-none placeholder:text-obsidian-300 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-saffron-400 px-4 text-sm font-semibold text-obsidian-950 shadow-gold-sm transition-colors hover:bg-saffron-300 sm:px-5"
                  >
                    <span>{labels.searchCta}</span>
                    <ArrowRight className="hidden h-4 w-4 sm:block rtl:rotate-180" aria-hidden />
                  </button>
                </form>

                {trimmed.length > 0 && (
                  <div
                    className={`absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-white/10 bg-obsidian-900/95 p-2 text-start shadow-2xl backdrop-blur-xl ${styles.result}`}
                  >
                    {matches.length > 0 ? (
                      <ul className="space-y-0.5">
                        {matches.map((product) => (
                          <li key={product.handle}>
                            <Link
                              href={`/products/${product.handle}`}
                              className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/[0.06]"
                            >
                              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-obsidian-800">
                                {product.image ? (
                                  <img
                                    src={product.image}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span
                                    className={`flex h-full w-full items-center justify-center bg-gradient-to-br text-lg ${product.gradient}`}
                                    aria-hidden
                                  >
                                    {product.emoji}
                                  </span>
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-ivory-100">
                                  {product.title}
                                </span>
                                <span className="block truncate text-[11px] text-obsidian-300">
                                  {product.category} · {product.vendor}
                                </span>
                              </span>
                              <ArrowUpRight
                                className="h-4 w-4 shrink-0 text-obsidian-300 rtl:-scale-x-100"
                                aria-hidden
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-3 py-3 text-xs leading-relaxed text-obsidian-300">
                        {labels.noResults}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full bg-saffron-400 px-4 py-2 text-xs font-semibold text-obsidian-950 shadow-gold-sm transition-all hover:-translate-y-0.5 hover:bg-saffron-300"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden />
                  {labels.home}
                </Link>
                {routes.map((route, index) => {
                  const Icon = ROUTE_ICONS[index % ROUTE_ICONS.length]
                  return (
                    <Link
                      key={route.href}
                      href={route.href}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-ivory-200 transition-colors hover:border-saffron-400/60 hover:bg-saffron-400/10 hover:text-saffron-300"
                    >
                      <Icon className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
                      {route.label}
                    </Link>
                  )
                })}
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-5">
              <NotFoundTroll
                bubbles={bubbles}
                tapHint={labels.tapHint}
                birdAria={labels.birdAria}
                mushroomAria={labels.mushroomAria}
                critterAria={labels.critterAria}
              />
            </div>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section
          aria-labelledby="nf-featured"
          className="border-t border-border bg-background py-12 sm:py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-saffron-500">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  {labels.hint}
                </p>
                <h2
                  id="nf-featured"
                  className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
                >
                  {labels.featuredTitle}
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">{labels.featuredSub}</p>
              </div>
              <Link
                href="/products"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-saffron-400 hover:text-saffron-400 sm:self-auto"
              >
                {labels.viewAll}
                <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
              </Link>
            </div>

            <div
              className={`mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 md:grid md:grid-cols-4 md:overflow-visible md:pb-0 ${styles.noScrollbar}`}
            >
              {featured.map((product) => (
                <div
                  key={product.handle}
                  className="w-[230px] shrink-0 snap-start sm:w-[260px] md:w-auto"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
