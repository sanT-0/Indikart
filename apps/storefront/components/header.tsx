'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChevronDown,
  Globe,
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react'
import { useCart } from '@/components/cart-provider'
import { useStorefrontPreferences } from '@/components/storefront-preferences'
import { categories as defaultCategories } from '@/lib/products'
import { LocaleSwitcher } from '@/components/locale-switcher'

const DESTINATION_COOKIE = 'indikartz_destination'

export function Header({
  destinations = [],
  categoryNames = [],
}: {
  destinations?: { code: string; name: string }[]
  categoryNames?: string[]
}) {
  const navCategories = categoryNames.length ? categoryNames : defaultCategories
  const pathname = usePathname()
  const router = useRouter()
  const [destination, setDestination] = useState('')
  const { count } = useCart()
  const {
    currency,
    toggleCurrency,
    theme,
    toggleTheme,
    wishlist,
    setCartDrawerOpen,
    setWishlistDrawerOpen,
    t,
  } = useStorefrontPreferences()

  const [catOpen, setCatOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const catRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const saved = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${DESTINATION_COOKIE}=`))
      ?.split('=')[1]
    setDestination(saved && /^[A-Z]{2}$/.test(saved) ? saved : '')
  }, [])

  const changeDestination = (code: string) => {
    setDestination(code)
    document.cookie = code
      ? `${DESTINATION_COOKIE}=${code}; path=/; max-age=${180 * 24 * 3600}; samesite=lax`
      : `${DESTINATION_COOKIE}=; path=/; max-age=0; samesite=lax`
    router.refresh()
  }

  useEffect(() => {
    setCatOpen(false)
    setAccountOpen(false)
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCatOpen(false)
        setAccountOpen(false)
        setMobileOpen(false)
      }
    }
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node
      if (catRef.current && !catRef.current.contains(target)) setCatOpen(false)
      if (accountRef.current && !accountRef.current.contains(target)) setAccountOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    document.addEventListener('mousedown', handleOutside)
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.removeEventListener('mousedown', handleOutside)
    }
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:h-[72px] sm:gap-4 sm:px-6 lg:px-8">
        {/* Existing Indikartz logo preserved */}
        <Link
          href="/"
          className="flex shrink-0 items-center rounded-xl bg-ivory-100/95 px-2.5 py-1 ring-1 ring-saffron-400/30 shadow-sm transition-transform hover:scale-[1.01] dark:bg-ivory-100"
          aria-label="Indikartz home"
        >
          <img src="/brand/logo.png" alt="Indikartz" className="h-8 w-auto sm:h-9" />
        </Link>

        {/* Primary Navigation */}
        <nav
          aria-label="Main navigation"
          className="ml-4 hidden items-center gap-7 text-sm font-medium lg:flex"
        >
          <NavLink href="/" active={pathname === '/'}>
            {t('nav.home')}
          </NavLink>
          <NavLink href="/products" active={pathname.startsWith('/products')}>
            {t('nav.shop')}
          </NavLink>

          <div ref={catRef} className="relative">
            <button
              type="button"
              onClick={() => setCatOpen((o) => !o)}
              aria-expanded={catOpen}
              aria-haspopup="menu"
              className="inline-flex h-11 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>Categories</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${catOpen ? 'rotate-180 text-saffron-400' : ''}`}
                aria-hidden
              />
            </button>

            {catOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-border bg-card p-2 shadow-2xl ring-1 ring-saffron-400/15 animate-slide-down"
              >
                <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-saffron-500">
                  Browse Indian Craft
                </div>
                {navCategories.map((c) => (
                  <Link
                    key={c}
                    role="menuitem"
                    href={`/products?category=${encodeURIComponent(c)}`}
                    className="flex flex-col rounded-xl px-3 py-2.5 transition-colors hover:bg-muted"
                  >
                    <span className="text-sm font-semibold text-foreground">{t(`cats.${c}`)}</span>
                    <span className="text-xs text-muted-foreground">
                      {t(`catDesc.${c}`)}
                    </span>
                  </Link>
                ))}
                <div className="mt-1 border-t border-border pt-1">
                  <Link
                    role="menuitem"
                    href="/products"
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-saffron-500 hover:bg-muted"
                  >
                    <span>{t('nav.exploreCatalog')}</span>
                    <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink href="/about" active={false}>
            {t('nav.about')}
          </NavLink>
          <NavLink href="/contact" active={false}>
            {t('nav.contact')}
          </NavLink>
        </nav>

        {/* Right Controls */}
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <form action="/products" role="search" className="relative hidden md:block">
            <label className="relative block">
              <span className="sr-only">{t('nav.searchPlaceholder')}</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                placeholder={t('nav.searchPlaceholder')}
                className="h-10 w-44 rounded-full border border-border bg-muted/70 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition-all focus:w-56 focus:border-saffron-400/60 focus:bg-card lg:w-52 lg:focus:w-64"
              />
            </label>
          </form>

          {/* Language Switcher */}
          <div className="hidden md:block">
            <LocaleSwitcher />
          </div>

          {/* Currency Switcher */}
          <button
            type="button"
            onClick={toggleCurrency}
            aria-label={`Currency: ${currency}. Click to switch`}
            title="Switch display currency (INR / USD)"
            className="hidden h-11 items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 text-xs font-semibold text-foreground transition-colors hover:border-saffron-400/50 hover:text-saffron-400 md:inline-flex"
          >
            <Globe className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
            <span>{currency === 'INR' ? '₹ INR' : '$ USD'}</span>
          </button>

          {/* Theme Toggle (Obsidian Dark / Ivory Light) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Ivory light theme' : 'Switch to Obsidian dark theme'}
            title={theme === 'dark' ? 'Ivory Editorial Mode' : 'Obsidian Gold Mode'}
            className="hidden h-11 w-11 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground transition-colors hover:border-saffron-400/50 hover:text-saffron-400 md:inline-flex"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden />
            ) : (
              <Moon className="h-4 w-4" aria-hidden />
            )}
          </button>

          {/* Account / Channel Hub */}
          <div ref={accountRef} className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setAccountOpen((o) => !o)}
              aria-expanded={accountOpen}
              aria-label="Account and delivery channel"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground transition-colors hover:border-saffron-400/50 hover:text-saffron-400"
            >
              <User className="h-4 w-4" aria-hidden />
            </button>

            {accountOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-border bg-card p-3 shadow-2xl ring-1 ring-saffron-400/15 animate-slide-down">
                <div className="flex items-center gap-2 border-b border-border pb-2.5">
                  <Sparkles className="h-4 w-4 text-saffron-400" aria-hidden />
                  <div>
                    <p className="text-xs font-semibold text-foreground">{t('nav.buyerHub')}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {currency === 'INR' ? 'India Domestic · GST + UPI' : 'Global Export · DDP + Stripe'}
                    </p>
                  </div>
                </div>
                <label className="mt-2 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Ship to
                  <select
                    value={destination}
                    onChange={(e) => changeDestination(e.target.value)}
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-2 text-xs text-foreground"
                  >
                    <option value="">All destinations</option>
                    {destinations.map((c) => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <div className="mt-2 space-y-1 text-sm">
                  <Link
                    href="/products"
                    className="block rounded-xl px-3 py-2 text-foreground transition-colors hover:bg-muted"
                  >
                    Browse Marketplace
                  </Link>
                  <Link
                    href="/cart"
                    className="block rounded-xl px-3 py-2 text-foreground transition-colors hover:bg-muted"
                  >
                    Shopping Bag ({count})
                  </Link>
                  <Link
                    href="/account"
                    className="block rounded-xl px-3 py-2 text-foreground transition-colors hover:bg-muted"
                  >
                    {t('nav.account')}
                  </Link>
                  <Link
                    href="/login"
                    className="block rounded-xl px-3 py-2 text-foreground transition-colors hover:bg-muted"
                  >
                    {t('nav.signIn')}
                  </Link>
                  <Link
                    href="/register"
                    className="block rounded-xl px-3 py-2 text-foreground transition-colors hover:bg-muted"
                  >
                    {t('nav.register')}
                  </Link>
                  <Link
                    href="/checkout"
                    className="block rounded-xl px-3 py-2 font-medium text-saffron-500 transition-colors hover:bg-muted"
                  >
                    Express Checkout →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => setWishlistDrawerOpen(true)}
            aria-label={`${t('nav.saved')}, ${wishlist.length}`}
            className="relative hidden h-11 w-11 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground transition-colors hover:border-saffron-400/50 hover:text-saffron-400 md:inline-flex"
          >
            <Heart className="h-4 w-4" aria-hidden />
            {wishlist.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron-400 px-1 text-[10px] font-bold text-obsidian-950">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Cart */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`${t('nav.bag')}, ${count}`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground transition-colors hover:border-saffron-400/50 hover:text-saffron-400"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden />
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron-400 px-1 text-[10px] font-bold text-obsidian-950">
              {count}
            </span>
          </button>

          {/* Mobile Menu */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-4 lg:hidden">
          <form action="/products" role="search" className="mb-4">
            <label className="relative block">
              <span className="sr-only">{t('nav.searchPlaceholder')}</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                placeholder={t('nav.searchPlaceholderShort')}
                className="h-11 w-full rounded-full border border-border bg-muted pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </label>
          </form>
          <nav className="grid gap-1 text-sm font-medium" aria-label="Mobile navigation">
            <Link href="/" className="rounded-xl px-3 py-2.5 hover:bg-muted">
              {t('nav.home')}
            </Link>
            <Link href="/products" className="rounded-xl px-3 py-2.5 hover:bg-muted">
              {t('nav.shop')}
            </Link>
            {navCategories.map((c) => (
              <Link
                key={c}
                href={`/products?category=${encodeURIComponent(c)}`}
                className="rounded-xl px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {t(`cats.${c}`)}
              </Link>
            ))}
            <Link href="/cart" className="rounded-xl px-3 py-2.5 text-saffron-500 hover:bg-muted">
              {t('nav.bag')} ({count})
            </Link>
            <Link href="/account" className="rounded-xl px-3 py-2.5 hover:bg-muted">
              {t('nav.account')}
            </Link>
            <Link href="/login" className="rounded-xl px-3 py-2.5 hover:bg-muted">
              {t('nav.signIn')}
            </Link>
            <div className="mt-2 flex items-center justify-between rounded-xl border border-border px-3 py-2">
              <span className="text-xs text-muted-foreground">{t('common.language')}</span>
              <LocaleSwitcher />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleCurrency}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/50 text-xs font-semibold text-foreground"
              >
                <Globe className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
                {currency === 'INR' ? '₹ INR' : '$ USD'}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/50 text-xs font-semibold text-foreground"
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-saffron-400" aria-hidden />
                )}
                {theme === 'dark' ? 'Ivory mode' : 'Dark mode'}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={`relative py-2 transition-colors ${
        active ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {children}
      {active && (
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-saffron-400"
        />
      )}
    </Link>
  )
}
