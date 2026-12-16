import { cookies } from 'next/headers'
import Link from 'next/link'
import { getAccount } from '@/lib/auth'
import { getCatalog } from '@/lib/live-products'
import { fetchStoreCatalogue } from '@/lib/catalog'
import { RfqRequestForm } from '@/components/rfq-request-form'

export const metadata = { title: 'Request a quotation' }

const FALLBACK_COUNTRIES = [
  { code: 'IN', name: 'India' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
]

export default async function NewRfqPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; qty?: string; from?: string; country?: string }>
}) {
  const account = await getAccount()
  if (!account) return null
  const sp = await searchParams
  const rawDestination = (await cookies()).get('indikartz_destination')?.value?.toUpperCase() ?? ''
  const destination = sp.country?.toUpperCase() || rawDestination

  const [catalog, storeCatalogue] = await Promise.all([getCatalog(), fetchStoreCatalogue()])

  const products = catalog
    .filter((p) => p.id)
    .map((p) => ({
      product_id: p.id as string,
      variant_id: p.variantId ?? null,
      handle: p.handle,
      title: p.title,
      unit: p.unit ?? 'piece',
      vendor: p.vendor,
    }))

  const countries =
    storeCatalogue?.countries
      .filter((c) => c.is_export_destination || c.code === 'IN')
      .map((c) => ({ code: c.code, name: c.name })) ?? FALLBACK_COUNTRIES

  const initialProduct = sp.product ? catalog.find((p) => p.handle === sp.product) : undefined
  const initialItems =
    initialProduct?.id
      ? [
          {
            product_id: initialProduct.id,
            variant_id: initialProduct.variantId ?? null,
            title: initialProduct.title,
            quantity: Math.max(1, Math.floor(Number(sp.qty) || initialProduct.moq || 1)),
            unit: initialProduct.unit ?? 'piece',
          },
        ]
      : []

  const preferredCountry = String(account.profile.preferred_country ?? '').toUpperCase()
  const initialCountry = countries.some((c) => c.code === destination)
    ? destination
    : countries.some((c) => c.code === preferredCountry)
      ? preferredCountry
      : 'IN'

  const customer = account.customer
  const defaults = {
    company_name: account.business?.company_name ?? '',
    contact_name:
      account.business?.contact_name ??
      ([customer.first_name, customer.last_name].filter(Boolean).join(' ') || ''),
    contact_phone:
      account.business?.contact_phone ?? account.profile.phone ?? customer.phone ?? '',
    email: customer.email,
  }

  return (
    <section className="max-w-3xl">
      <div className="mb-6">
        <Link href="/account/rfqs" className="text-xs text-muted-foreground hover:text-foreground">
          ← Quotation requests
        </Link>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">Request a quotation</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask sellers for bulk or business pricing. You&apos;ll see each quote version here, then accept
          the one you want to turn into an order.
        </p>
      </div>
      <RfqRequestForm
        products={products}
        countries={countries}
        initialItems={initialItems}
        initialCountry={initialCountry}
        fromCart={sp.from === 'cart'}
        defaults={defaults}
      />
    </section>
  )
}
