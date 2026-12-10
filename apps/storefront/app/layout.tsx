import type { Metadata } from 'next'
import './globals.css'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'

export const metadata: Metadata = {
  title: {
    default: 'Indikart — Authentic Indian products, shipped worldwide',
    template: '%s · Indikart',
  },
  description:
    'Handicrafts, textiles, spices and ayurveda from verified Indian makers. Shop in INR or ship worldwide.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
