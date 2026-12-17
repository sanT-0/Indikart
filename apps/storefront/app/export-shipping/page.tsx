import type { Metadata } from 'next'
import Link from 'next/link'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Export & shipping' }

export default async function ExportShippingPage() {
  const { t } = await getT()
  return (
    <StaticPage
      title={t('pages.exportShipping.title')}
      intro={t('pages.exportShipping.intro')}
    >
      <PageSection title="Destinations">
        <p>
          We ship across India (domestic) and to our active export destinations. Each product page
          shows availability for your selected destination; some products are restricted in some
          countries until compliance verification is complete for that lane.
        </p>
      </PageSection>

      <PageSection title="Landed-cost estimates">
        <p>
          Before you order, the estimate on the product and in your bag breaks down:
        </p>
        <ul>
          <li>Product subtotal at your resolved price (tier → wholesale → retail)</li>
          <li>Shipping and handling for the destination</li>
          <li>Duty estimate and tax — clearly marked as estimates, never guaranteed</li>
          <li>Display-currency conversion using the frozen FX snapshot for your order</li>
        </ul>
        <p>
          Customs authorities in the destination country decide final duties. We prepare honest
          documentation (HS codes, commercial invoice, packing list) so clearance is smooth, but
          we cannot prepay or guarantee another government&apos;s charges.
        </p>
      </PageSection>

      <PageSection title="Export documentation">
        <p>
          Every export order moves through a documented checklist — commercial invoice, packing
          list and certificate of origin where the category or destination requires it — with
          customs status tracked per order. Your invoice and packing list PDFs are downloadable
          from your order page once processing advances.
        </p>
      </PageSection>

      <PageSection title="Tracking">
        <p>
          Shipments carry a carrier, tracking number and an event timeline (packed → shipped →
          in transit → out for delivery → delivered). Track any order with its id and the checkout
          email on the <Link href="/order">order tracking page</Link>; business buyers see the
          same timelines plus shipment exceptions from their account.
        </p>
      </PageSection>

      <PageSection title="Exceptions">
        <p>
          Delays, damage, loss or customs holds are logged as exceptions on the shipment. Our ops
          team works each one to resolution; you will see the resolution note on the tracking
          timeline, and material disruptions are communicated by email.
        </p>
      </PageSection>
    </StaticPage>
  )
}
