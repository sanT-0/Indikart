import type { Metadata } from 'next'
import Link from 'next/link'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'How it works' }

export default async function HowItWorksPage() {
  const { t } = await getT()
  return (
    <StaticPage title={t('pages.howItWorks.title')} intro={t('pages.howItWorks.intro')}>
      <PageSection title="Buy as an individual">
        <ol>
          <li>Browse the catalogue and open a product. The page shows unit price, MOQ, tiers, and a landed-cost estimate for your destination.</li>
          <li>Add to bag and go to checkout. Enter your address — the estimate recalculates with real shipping, handling, duty estimate and tax.</li>
          <li>Pay and confirm. You get an order id you can track any time with your email on the order-tracking page.</li>
        </ol>
      </PageSection>

      <PageSection title="Buy as a business">
        <ol>
          <li>
            Create an account and add your business profile. Once approved you unlock wholesale
            tier pricing and the RFQ desk.
          </li>
          <li>
            For bulk or custom requirements, raise an RFQ: product, quantity, destination and any
            specs. The trade desk routes it to verified exporters and you receive quotations
            (versioned, with INR-frozen terms).
          </li>
          <li>Accept a quotation — it converts into an order with the agreed terms locked in. Track shipments and documents from your account.</li>
        </ol>
        <p>
          Start from <Link href="/products">the catalogue</Link> or the product page&apos;s
          &ldquo;Request a quote&rdquo; action.
        </p>
      </PageSection>

      <PageSection title="What happens after you order">
        <ol>
          <li><strong>Confirmation.</strong> Order snapshot freezes price, FX rate and terms — later edits never change your historical order.</li>
          <li><strong>Export processing.</strong> Our ops team completes the document checklist (commercial invoice, packing list, certificate of origin where required) and clears customs.</li>
          <li><strong>Dispatch &amp; tracking.</strong> Every shipment gets a carrier, tracking number and an event timeline you can follow from your account or the order-tracking page.</li>
          <li><strong>Delivery &amp; documents.</strong> Invoices and packing lists are downloadable as PDFs from your order page.</li>
        </ol>
      </PageSection>

      <PageSection title="Returns and refunds">
        <p>
          Refunds follow a documented request → approve → process flow; processed refunds reduce
          your order&apos;s financials and are emailed to you. See the{' '}
          <Link href="/returns">returns page</Link> for the details.
        </p>
      </PageSection>
    </StaticPage>
  )
}
