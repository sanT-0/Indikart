'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getDict,
  isLocale,
  isRtl,
  translate,
  type Locale,
} from '@/lib/i18n'

export type CurrencyCode = 'INR' | 'USD'
export type StoreTheme = 'dark' | 'light'

type PreferencesContextValue = {
  currency: CurrencyCode
  setCurrency: (c: CurrencyCode) => void
  toggleCurrency: () => void
  theme: StoreTheme
  setTheme: (t: StoreTheme) => void
  toggleTheme: () => void
  wishlist: string[]
  isWishlisted: (handle: string) => boolean
  toggleWishlist: (handle: string) => void
  cartDrawerOpen: boolean
  setCartDrawerOpen: (open: boolean) => void
  wishlistDrawerOpen: boolean
  setWishlistDrawerOpen: (open: boolean) => void
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string, params?: Record<string, string | number>) => string
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

const CURRENCY_KEY = 'indikart-currency'
const THEME_KEY = 'indikart-theme'
const WISHLIST_KEY = 'indikart-wishlist'

function writeLocaleCookie(locale: Locale) {
  // Server components read this cookie for lang/dir and translated pages.
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${180 * 24 * 3600}; samesite=lax`
}

export function StorefrontPreferencesProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode
  initialLocale?: Locale
}) {
  const router = useRouter()
  const [currency, setCurrencyState] = useState<CurrencyCode>('INR')
  const [theme, setThemeState] = useState<StoreTheme>('dark')
  const [wishlist, setWishlist] = useState<string[]>([])
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false)
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

  useEffect(() => {
    const savedCurrency = localStorage.getItem(CURRENCY_KEY)
    if (savedCurrency === 'INR' || savedCurrency === 'USD') {
      setCurrencyState(savedCurrency)
    }

    const savedLocale = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${LOCALE_COOKIE}=`))
      ?.split('=')[1]
    if (isLocale(savedLocale)) {
      setLocaleState(savedLocale)
      document.documentElement.lang = savedLocale
      document.documentElement.dir = isRtl(savedLocale) ? 'rtl' : 'ltr'
    }

    const savedTheme = localStorage.getItem(THEME_KEY)
    const initialTheme: StoreTheme = savedTheme === 'light' ? 'light' : 'dark'
    setThemeState(initialTheme)
    document.documentElement.classList.toggle('dark', initialTheme === 'dark')

    try {
      const rawWishlist = localStorage.getItem(WISHLIST_KEY)
      if (rawWishlist) {
        const parsed = JSON.parse(rawWishlist)
        if (Array.isArray(parsed)) {
          setWishlist(parsed.filter((item): item is string => typeof item === 'string'))
        }
      }
    } catch {
      // Ignore malformed persisted wishlist data.
    }
  }, [])

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next)
    localStorage.setItem(CURRENCY_KEY, next)
  }, [])

  const toggleCurrency = useCallback(() => {
    setCurrency(currency === 'INR' ? 'USD' : 'INR')
  }, [currency, setCurrency])

  const setTheme = useCallback((next: StoreTheme) => {
    setThemeState(next)
    localStorage.setItem(THEME_KEY, next)
    document.documentElement.classList.toggle('dark', next === 'dark')
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setTheme])

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next)
      writeLocaleCookie(next)
      document.documentElement.lang = next
      document.documentElement.dir = isRtl(next) ? 'rtl' : 'ltr'
      // Re-render server components (pages read the cookie server-side).
      router.refresh()
    },
    [router]
  )

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translate(getDict(locale), key, params),
    [locale]
  )

  const isWishlisted = useCallback(
    (handle: string) => wishlist.includes(handle),
    [wishlist]
  )

  const toggleWishlist = useCallback((handle: string) => {
    setWishlist((prev) => {
      const next = prev.includes(handle) ? prev.filter((h) => h !== handle) : [...prev, handle]
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      toggleCurrency,
      theme,
      setTheme,
      toggleTheme,
      wishlist,
      isWishlisted,
      toggleWishlist,
      cartDrawerOpen,
      setCartDrawerOpen,
      wishlistDrawerOpen,
      setWishlistDrawerOpen,
      locale,
      setLocale,
      t,
    }),
    [
      currency,
      setCurrency,
      toggleCurrency,
      theme,
      setTheme,
      toggleTheme,
      wishlist,
      isWishlisted,
      toggleWishlist,
      cartDrawerOpen,
      wishlistDrawerOpen,
      locale,
      setLocale,
      t,
    ]
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function useStorefrontPreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) {
    throw new Error('useStorefrontPreferences must be used inside StorefrontPreferencesProvider')
  }
  return ctx
}
