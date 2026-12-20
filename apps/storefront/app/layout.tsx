import type { Metadata } from 'next'
import './globals.css'
import { getLocale, isRtl } from '@/lib/i18n/server'
import { Header } from '@/components/header'
import { fetchStoreCatalogue } from '@/lib/catalog'
import { Footer } from '@/components/footer'
import { CartProvider } from '@/components/cart-provider'
import { StorefrontPreferencesProvider } from '@/components/storefront-preferences'
import { CartDrawer } from '@/components/cart-drawer'
import { WishlistDrawer } from '@/components/wishlist-drawer'
import { MobileTabBar } from '@/components/mobile-tab-bar'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000'),
  title: {
    default: 'Indikartz — Authentic Indian products, shipped worldwide',
    template: '%s · Indikartz',
  },
  description:
    'Handicrafts, textiles, spices and Ayurveda from verified Indian makers. Shop in INR or ship worldwide with export paperwork handled.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const catalogue = await fetchStoreCatalogue()
  const destinations =
    catalogue?.countries
      .filter((c) => c.is_export_destination)
      .map((c) => ({ code: c.code, name: c.name })) ?? []
  const categoryNames = catalogue?.categories.map((c) => c.name) ?? []
  return (
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} className="dark" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col pb-[calc(env(safe-area-inset-bottom)+88px)] md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-saffron-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-obsidian-950"
        >
          Skip to main content
        </a>
        <StorefrontPreferencesProvider initialLocale={locale}>
          <CartProvider>
            <Header destinations={destinations} categoryNames={categoryNames} />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <CartDrawer />
            <WishlistDrawer />
            <MobileTabBar />
          </CartProvider>
        </StorefrontPreferencesProvider>
      </body>
    </html>
  )
}
