import Link from 'next/link'
import { requireDashboard } from '@/lib/session'
import { ProductWizard } from './wizard'

export const metadata = { title: 'Add product' }

export default async function NewProductPage() {
  await requireDashboard()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline">
          ← Products
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Add a product</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          It goes to review before appearing in the store.
        </p>
      </div>

      <ProductWizard
        categories={['Handicrafts', 'Textiles', 'Spices & Tea', 'Ayurveda', 'Home']}
      />
    </div>
  )
}
