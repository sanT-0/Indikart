import type { Metadata } from 'next'
import Link from 'next/link'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'FAQ' }

export default async function FaqPage() {
  const { t } = await getT()
  return (
    <StaticPage title={t('pages.faq.title')} intro={t('pages.faq.intro')}>
      <PageSection title="Orders & pricing">
        <h3>Why does the price differ between the product page and checkout?</h3>
        <p>
          The product page shows your display-currency estimate; checkout recalculates with the
          real shipping, handling, duty estimate and tax for your address. Your order freezes the
          price and FX rate at placement — later changes never alter a placed order.
        </p>
        <h3>What is MOQ?</h3>
        <p>
          Minimum order quantity — the smallest number of units a seller accepts per order for
          that product. It is shown on every product page.
        </p>
        <h3>Can I negotiate or buy in bulk?</h3>
        <p>
          Yes. Business accounts can raise an RFQ (request for quotation) from any product page;
          the trade desk routes it to verified exporters and you receive versioned quotations you
          can accept into an order.
        </p>
      </PageSection>

      <PageSection title="Shipping & customs">
        <h3>How long does delivery take?</h3>
        <p>
          Each product and destination shows estimated delivery days. Export legs typically take
          longer than domestic; the estimate on checkout uses the live shipping rule for your
          destination.
        </p>
        <h3>Will I pay customs duties?</h3>
        <p>
          Duties are set by the destination country. We show a clearly-labelled estimate at
          checkout and prepare complete documentation (HS code, commercial invoice, packing list)
          to keep clearance smooth — but we cannot guarantee or prepay another government&apos;s
          charges.
        </p>
        <h3>Can I track my shipment?</h3>
        <p>
          Yes. Every order has a tracking page (order id + your email) with the carrier, tracking
          number and a full event timeline, including any exceptions and their resolutions.
        </p>
      </PageSection>

      <PageSection title="Payments & refunds">
        <h3>Which payment methods work?</h3>
        <p>
          International cards and India UPI/cards/netbanking are being integrated; until a
          provider goes live, checkout uses the platform&apos;s manual confirmation flow and you
          will be contacted for settlement details.
        </p>
        <h3>How do refunds work?</h3>
        <p>
          Refunds follow a documented request → approve → process flow. Once processed, the amount
          returns to your original payment method (or is settled manually where the provider
          requires), and you receive a confirmation email.
        </p>
      </PageSection>

      <PageSection title="Accounts">
        <h3>Do I need an account to buy?</h3>
        <p>
          No — guest checkout works, and you can track any order with its id and checkout email.
          An account adds order history, invoices, RFQs and business-tier pricing.
        </p>
        <h3>What is a business account?</h3>
        <p>
          A verified buyer profile (company GSTIN and details) that unlocks wholesale tier
          pricing and the RFQ desk. Apply from your account page after registering.
        </p>
      </PageSection>

      <PageSection title="Still stuck?">
        <p>
          Email <a href="mailto:indikartzsupport@gmail.com">indikartzsupport@gmail.com</a> or read
          the <Link href="/export-shipping">export &amp; shipping</Link> and{' '}
          <Link href="/returns">returns</Link> pages.
        </p>
      </PageSection>
    </StaticPage>
  )
}
