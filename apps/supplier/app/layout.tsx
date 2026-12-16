import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Indikartzz Supplier',
    template: '%s · Indikartzz Supplier',
  },
  description: 'Manage your Indikartzz purchase orders and dispatch updates.',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">{children}</body>
    </html>
  )
}
