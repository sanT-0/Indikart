import Link from 'next/link'
import { getVendorCatalogue } from '@/lib/api'
import { getVendorToken, requireDashboard } from '@/lib/session'
import { ProductWizard } from './wizard'

export const metadata = { title: 'Add product' }

export default async function NewProductPage() {
  await requireDashboard()
  const token = await getVendorToken()
  const catalogue = token ? await getVendorCatalogue(token) : null
  const categories = catalogue?.categories.map((c) => c.name) ?? [
    'Handicrafts',
    'Textiles',
    'Spices & Tea',
    'Ayurveda',
    'Home',
  ]
  const countries = catalogue?.countries ?? [
    { code: 'GB', name: 'United Kingdom', currency_code: 'GBP', min_days: 4, max_days: 6 },
    { code: 'US', name: 'United States', currency_code: 'USD', min_days: 5, max_days: 7 },
    { code: 'CA', name: 'Canada', currency_code: 'CAD', min_days: 5, max_days: 8 },
    { code: 'AE', name: 'United Arab Emirates', currency_code: 'AED', min_days: 3, max_days: 5 },
    { code: 'AU', name: 'Australia', currency_code: 'AUD', min_days: 6, max_days: 9 },
  ]
  const units = catalogue?.units ?? [
    { code: 'piece', name: 'Piece', symbol: 'pc' },
    { code: 'packet', name: 'Packet', symbol: 'pkt' },
    { code: 'box', name: 'Box', symbol: 'box' },
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline">
          ← Products
        </Link>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">Add a product</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          It goes to review before appearing in the store.
        </p>
      </div>

      <ProductWizard categories={categories} countries={countries} units={units} />
    </div>
  )
}
