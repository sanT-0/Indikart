import type { Metadata } from 'next'
import './globals.css'
import { getLocale, isRtl } from '@/lib/i18n/server'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { CartProvider } from '@/components/cart-provider'
import { StorefrontPreferencesProvider } from '@/components/storefront-preferences'
import { CartDrawer } from '@/components/cart-drawer'
import { WishlistDrawer } from '@/components/wishlist-drawer'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000'),
  title: {
    default: 'Indikart — Authentic Indian products, shipped worldwide',
    template: '%s · Indikart',
  },
  description:
    'Handicrafts, textiles, spices and Ayurveda from verified Indian makers. Shop in INR or ship worldwide with export paperwork handled.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} className="dark" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-saffron-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-obsidian-950"
        >
          Skip to main content
        </a>
        <StorefrontPreferencesProvider initialLocale={locale}>
          <CartProvider>
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <CartDrawer />
            <WishlistDrawer />
          </CartProvider>
        </StorefrontPreferencesProvider>
      </body>
    </html>
  )
}
