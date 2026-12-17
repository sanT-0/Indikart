import type { Metadata } from 'next'
import Link from 'next/link'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Contact' }

const SUPPORT_EMAIL = 'indikartzsupport@gmail.com'

export default async function ContactPage() {
  const { t } = await getT()
  return (
    <StaticPage title={t('pages.contact.title')} intro={t('pages.contact.intro')}>
      <PageSection title="Write to us">
        <p>
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> — a human reads every
          message. Include your order id (if any) and we will come back to you quickly.
        </p>
      </PageSection>

      <PageSection title="What we can help with">
        <ul>
          <li><strong>Orders &amp; tracking:</strong> shipment status, delays, delivery exceptions, document copies.</li>
          <li><strong>Bulk &amp; custom:</strong> raise an <Link href="/products">RFQ</Link> from any product page, or email us and the trade desk will route it.</li>
          <li><strong>Business accounts:</strong> wholesale tier approval, business profile verification, invoice/GST questions.</li>
          <li><strong>Refunds:</strong> start from your order page or email us; refunds follow the documented request → approve → process flow.</li>
          <li><strong>Selling:</strong> vendor onboarding (KYC, categories, export compliance) — email us from your business address.</li>
        </ul>
      </PageSection>

      <PageSection title="Response times">
        <p>
          We aim to respond within one business day. Export documentation and customs questions
          during processing windows may take a little longer; order-related email is answered in
          the order of receipt.
        </p>
      </PageSection>

      <PageSection title="Registered details">
        <p>
          The legal seller name, address, GSTIN and IEC shown on your invoice are the registered
          details of record for your order; they appear on the commercial invoice and GST/tax
          invoice PDFs downloadable from your order page.
        </p>
      </PageSection>
    </StaticPage>
  )
}
