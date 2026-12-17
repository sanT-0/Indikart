import type { Metadata } from 'next'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'About Indikartz' }

export default async function AboutPage() {
  const { t } = await getT()
  return (
    <StaticPage title={t('pages.about.title')} intro={t('pages.about.intro')}>
      <PageSection title="What we do">
        <p>
          Indikartz connects India&apos;s verified exporters, artisans and small manufacturers with
          buyers around the world — and with businesses inside India. One marketplace, two ways to
          buy: direct checkout for standard orders, and a request-for-quotation (RFQ) desk for
          bulk, custom or negotiated trade.
        </p>
        <p>
          Every product listing carries the details a cross-border buyer actually needs: HS code,
          unit of measure, minimum order quantity, export compliance status, destination
          availability and a landed-cost estimate in your currency before you commit.
        </p>
      </PageSection>

      <PageSection title="How we work">
        <ul>
          <li>
            <strong>Verified sellers.</strong> Vendors complete KYC (GST certificate, PAN,
            cancelled cheque, signatory ID) that our operations team reviews before they can
            trade. Product-level export compliance is verified per destination country.
          </li>
          <li>
            <strong>Two fulfilment models.</strong> Marketplace orders ship from the vendor with
            tracking you can follow. Merchant-exporter orders are fulfilled by Indikartz itself,
            sourced from our supply network — one seller of record, one invoice, one point of
            accountability.
          </li>
          <li>
            <strong>Honest pricing.</strong> Prices show in Indian rupees and your display
            currency using a documented exchange-rate snapshot. Duties and taxes are estimates,
            clearly labelled as such — never guaranteed.
          </li>
        </ul>
      </PageSection>

      <PageSection title="What we sell">
        <p>
          Heritage categories first: handicrafts (brassware, sheesham and rosewood art), textiles,
          spices &amp; tea, Ayurveda and home decor — sourced from Indian makers, packed for
          export, documented for customs.
        </p>
      </PageSection>

      <PageSection title="Talk to us">
        <p>
          Questions about a product, an order or a bulk requirement? Write to{' '}
          <a href="mailto:indikartzsupport@gmail.com">indikartzsupport@gmail.com</a> — a human
          reads every message. Buyers with a business account can also raise an RFQ and receive
          quotations from the trade desk.
        </p>
      </PageSection>
    </StaticPage>
  )
}
