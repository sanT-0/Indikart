import type { Metadata } from 'next'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Terms of service' }

const UPDATED = '17 December 2026'

export default async function TermsPage() {
  const { t } = await getT()
  return (
    <StaticPage
      title={t('pages.terms.title')}
      intro={`${t('pages.terms.intro')} Last updated: ${UPDATED}.`}
    >
      <PageSection title="1. About these terms">
        <p>
          Indikartz is an export marketplace operated from India. These terms govern access to and
          use of the platform by buyers, vendors and suppliers. The registered seller of record for
          your order (Indikartz or the relevant vendor, depending on the fulfilment model shown on
          your invoice) is identified on the invoice PDF. By placing an order you accept these
          terms.
        </p>
      </PageSection>

      <PageSection title="2. Accounts">
        <p>
          You must provide accurate registration information and keep it updated. Business accounts
          require verified company details. You are responsible for activity under your
          credentials. We may suspend accounts used for fraud, abuse or illegal trade.
        </p>
      </PageSection>

      <PageSection title="3. Orders & pricing">
        <ul>
          <li>Product pages, cart and checkout show prices, MOQ, tier rules and landed-cost estimates. Estimates for duties/taxes are indicative and not guaranteed — destination customs authorities decide final charges.</li>
          <li>When an order is placed, its price, currency and FX snapshot are frozen. Neither party may unilaterally change a placed order.</li>
          <li>We may cancel an order (with full refund of amounts captured) for pricing errors, stock errors, compliance restrictions or suspected fraud; you will be notified.</li>
          <li>RFQ quotations are versioned and time-bound; accepting a quotation converts it into an order on the frozen terms.</li>
        </ul>
      </PageSection>

      <PageSection title="4. Payment">
        <p>
          Payment is collected through the provider configured for your destination and currency.
          An order is confirmed when payment is captured (or, for cash-on-delivery where offered,
          when the obligation is settled per the delivery terms shown). Failed payments can be
          retried from your account or by contacting support.
        </p>
      </PageSection>

      <PageSection title="5. Shipping, customs & risk">
        <ul>
          <li>Delivery windows are estimates. Export shipments depend on carriers and customs clearance outside our control.</li>
          <li>You are responsible for providing a complete, correct shipping address and for any import permissions required in your country.</li>
          <li>Exceptions (delay, damage, loss, customs hold) are logged and worked to resolution; material disruptions are communicated by email.</li>
        </ul>
      </PageSection>

      <PageSection title="6. Refunds & cancellation">
        <p>
          Refunds follow the documented request → approve → process flow and are returned to the
          original payment method where the provider supports it. Cancellation before dispatch is
          subject to the fulfilment stage; after dispatch, the returns policy applies.
        </p>
      </PageSection>

      <PageSection title="7. Acceptable use">
        <p>
          No scraping, resale of platform data, attempts to circumvent rate limits or security
          controls, counterfeit or restricted goods, or trade in violation of applicable
          export-control and sanctions laws. Vendors must list only goods they are verified and
          licensed to export.
        </p>
      </PageSection>

      <PageSection title="8. Intellectual property">
        <p>
          Platform software, branding and content belong to Indikartz. Product listings, images and
          descriptions provided by vendors remain the property of the respective sellers, who
          grant the platform the right to display them for trade.
        </p>
      </PageSection>

      <PageSection title="9. Liability">
        <p>
          To the maximum extent permitted by law, our aggregate liability for any claim relating
          to an order is limited to the amount paid for that order. Nothing in these terms excludes
          liability that cannot be excluded by law.
        </p>
      </PageSection>

      <PageSection title="10. Governing law">
        <p>
          These terms are governed by the laws of India, with exclusive jurisdiction of the courts
          at the seller&apos;s registered place of business (shown on your invoice). Disputes with
          business buyers may first be referred to the support desk for good-faith resolution.
        </p>
      </PageSection>

      <PageSection title="11. Changes">
        <p>
          We may update these terms; the revised date above reflects the current version.
          Continued use after changes constitutes acceptance. Questions:{' '}
          <a href="mailto:indikartzsupport@gmail.com">indikartzsupport@gmail.com</a>.
        </p>
      </PageSection>
    </StaticPage>
  )
}
