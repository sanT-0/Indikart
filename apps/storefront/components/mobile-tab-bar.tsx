'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Home, Search, ShoppingBag, User, X } from 'lucide-react'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

const tabs = [
  { key: 'home', href: '/', label: 'nav.home', icon: Home },
  { key: 'shop', href: '/products', label: 'nav.shop', icon: ShoppingBag },
] as const

export function MobileTabBar() {
  const pathname = usePathname()
  const { wishlist, wishlistDrawerOpen, setWishlistDrawerOpen, t } = useStorefrontPreferences()
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!searchOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [searchOpen])

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <>
      <nav
        aria-label={t('nav.mobileNav')}
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 md:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch gap-0.5 rounded-[24px] border border-white/10 bg-obsidian-950/95 p-1.5 text-ivory-200 shadow-[0_18px_44px_-12px_rgba(0,0,0,0.9)] ring-1 ring-black/40 backdrop-blur-xl">
          {tabs.map(({ key, href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={key}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[17px] px-1 pb-1.5 pt-1.5 text-[9px] font-bold leading-none transition-colors ${
                  active
                    ? 'bg-saffron-400 text-obsidian-950 shadow-[0_8px_20px_-7px_rgba(255,173,64,0.75)]'
                    : 'text-ivory-200/65 hover:text-ivory-100'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden />
                <span className="truncate">{t(label)}</span>
              </Link>
            )
          })}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[17px] px-1 pb-1.5 pt-1.5 text-[9px] font-bold leading-none transition-colors ${
              searchOpen
                ? 'bg-saffron-400 text-obsidian-950'
                : 'text-ivory-200/65 hover:text-ivory-100'
            }`}
          >
            <Search className="h-[19px] w-[19px]" aria-hidden />
            <span className="truncate">{t('nav.search')}</span>
          </button>

          <button
            type="button"
            onClick={() => setWishlistDrawerOpen(true)}
            aria-label={`${t('nav.saved')}, ${wishlist.length}`}
            className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[17px] px-1 pb-1.5 pt-1.5 text-[9px] font-bold leading-none transition-colors ${
              wishlistDrawerOpen
                ? 'bg-saffron-400 text-obsidian-950'
                : 'text-ivory-200/65 hover:text-ivory-100'
            }`}
          >
            <span className="relative">
              <Heart className="h-[19px] w-[19px]" aria-hidden />
              {wishlist.length > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-saffron-400 px-0.5 text-[8px] font-black text-obsidian-950">
                  {wishlist.length}
                </span>
              )}
            </span>
            <span className="truncate">{t('nav.saved')}</span>
          </button>

          <Link
            href="/account"
            aria-current={isActive('/account') ? 'page' : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[17px] px-1 pb-1.5 pt-1.5 text-[9px] font-bold leading-none transition-colors ${
              isActive('/account')
                ? 'bg-saffron-400 text-obsidian-950'
                : 'text-ivory-200/65 hover:text-ivory-100'
            }`}
          >
            <User className="h-[19px] w-[19px]" aria-hidden />
            <span className="truncate">{t('nav.account')}</span>
          </Link>
        </div>
      </nav>

      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('nav.searchPlaceholder')}
          className="fixed inset-0 z-[60] flex items-end bg-obsidian-950/70 px-3 pb-[calc(env(safe-area-inset-bottom)+84px)] backdrop-blur-sm md:hidden"
          onClick={() => setSearchOpen(false)}
        >
          <form
            action="/products"
            method="get"
            role="search"
            onClick={(e) => e.stopPropagation()}
            onSubmit={() => setSearchOpen(false)}
            className="mx-auto w-full max-w-md rounded-[24px] border border-border bg-card p-3 shadow-2xl animate-slide-up"
          >
            <div className="flex items-center gap-2">
              <label className="relative flex-1">
                <span className="sr-only">{t('nav.searchPlaceholder')}</span>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  name="q"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                  placeholder={t('nav.searchPlaceholderShort')}
                  className="h-12 w-full rounded-full border border-border bg-muted pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-saffron-400/60"
                />
              </label>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <button
              type="submit"
              className="mt-2 h-11 w-full rounded-full bg-saffron-400 text-sm font-bold text-obsidian-950 transition-colors hover:bg-saffron-300"
            >
              {t('nav.search')}
            </button>
          </form>
        </div>
      )}
    </>
  )
}