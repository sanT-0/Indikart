'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Globe, ShieldCheck, Truck } from 'lucide-react'

export function Footer() {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  return (
    <footer
      id="contact"
      className="mt-20 border-t border-border bg-muted/40 dark:bg-obsidian-950"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Newsletter & Craft Dispatch */}
        <div className="mb-12 flex flex-col justify-between gap-6 rounded-3xl border border-border bg-card p-6 sm:p-8 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-400/30 bg-saffron-500/10 px-3 py-1 text-xs font-semibold text-saffron-500">
              Verified Indian Makers
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
              Receive seasonal craft drops &amp; artisan stories
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Curated collections from Rajasthan, Kanchipuram, Darjeeling, and Kashmir.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (email.trim()) {
                setSubscribed(true)
                setEmail('')
              }
            }}
            className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
          >
            <label className="flex-1">
              <span className="sr-only">Email address for craft newsletter</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (subscribed) setSubscribed(false)
                }}
                placeholder="you@example.com"
                className="h-12 w-full rounded-full border border-border bg-background px-5 text-sm text-foreground placeholder:text-muted-foreground focus:border-saffron-400"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 shadow-gold-sm transition-colors hover:bg-saffron-300"
            >
              {subscribed ? (
                <>
                  <Check className="h-4 w-4" aria-hidden />
                  <span>Subscribed</span>
                </>
              ) : (
                <>
                  <span>Subscribe</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Grid */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-ivory-100/95 px-2.5 py-1 ring-1 ring-saffron-400/30 shadow-sm dark:bg-ivory-100"
            >
              <img src="/brand/logo.png" alt="Indikart" className="h-7 w-auto" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Authentic Indian products, shipped to India and the world. One curated catalog, dual
              domestic and export compliance.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1">
                <Truck className="h-3 w-3 text-saffron-400" aria-hidden />
                India &amp; Global
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1">
                <ShieldCheck className="h-3 w-3 text-saffron-400" aria-hidden />
                GST &amp; IEC Ready
              </span>
            </div>
          </div>

          <FooterCol
            title="Shop"
            links={[
              { label: 'All products', href: '/products' },
              { label: 'Handicrafts', href: '/products?category=Handicrafts' },
              { label: 'Textiles', href: '/products?category=Textiles' },
              { label: 'Spices & Tea', href: '/products?category=Spices%20%26%20Tea' },
              { label: 'Ayurveda & Home', href: '/products?category=Ayurveda' },
            ]}
          />
          <FooterCol
            title="Channels & Trade"
            links={[
              { label: 'India Domestic (INR)', href: '/products' },
              { label: 'Global Export (DDP)', href: '/products' },
              { label: 'Artisan Heritage', href: '/#heritage' },
              { label: 'Shopping Bag', href: '/cart' },
            ]}
          />
          <FooterCol
            title="Trust & Compliance"
            links={[
              { label: 'GST & Tax Invoices', href: '/checkout' },
              { label: 'HS Code & Export Docs', href: '/products' },
              { label: 'Buyer Protection', href: '/#contact' },
              { label: '24/7 Concierge', href: '/#contact' },
            ]}
          />
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Indikart. Made in India, shipped worldwide.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
              <span>INR ₹ · USD $ · DDP 20+ Countries</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({
  title,
  links,
}: {
  title: string
  links: { label: string; href: string }[]
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="transition-colors hover:text-saffron-400">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
