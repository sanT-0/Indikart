import type { Metadata } from 'next'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Privacy policy' }

const UPDATED = '17 December 2026'

export default async function PrivacyPage() {
  const { t } = await getT()
  return (
    <StaticPage
      title={t('pages.privacy.title')}
      intro={`${t('pages.privacy.intro')} Last updated: ${UPDATED}.`}
    >
      <PageSection title="1. What we collect">
        <ul>
          <li><strong>Account data:</strong> name, email, phone, and (for business accounts) company name, GSTIN and address you provide.</li>
          <li><strong>Order data:</strong> shipping/billing addresses, order contents, prices, currency and FX snapshot, payment references (never full card numbers — payment providers handle card data).</li>
          <li><strong>Usage data:</strong> basic server logs (IP, user agent, timestamps) used for abuse prevention and rate limiting.</li>
          <li><strong>Communication data:</strong> emails you send to support and the notification emails we send you.</li>
        </ul>
      </PageSection>

      <PageSection title="2. Why we use it">
        <ul>
          <li>To fulfil orders: processing, export documentation, shipping, delivery and after-sales.</li>
          <li>To invoice correctly (GST/tax invoices for India, commercial invoices for export).</li>
          <li>To prevent fraud and abuse (rate limiting, webhook signature verification, audit logs of operator actions).</li>
          <li>To send transactional email: order confirmations, dispatch/delivery updates, refund notices, RFQ and quotation messages.</li>
        </ul>
        <p>We do not sell your personal data.</p>
      </PageSection>

      <PageSection title="3. Who sees it">
        <ul>
          <li><strong>Sellers:</strong> for marketplace orders, the relevant vendor sees your name, address and order contents to fulfil. Merchant-exporter orders are fulfilled by Indikartz; supplier details stay internal.</li>
          <li><strong>Logistics & customs:</strong> carrier and customs authorities receive the address, contents and value needed for cross-border movement.</li>
          <li><strong>Payment providers:</strong> the amount and order reference needed to take payment.</li>
          <li><strong>Service providers:</strong> hosting, email delivery and search infrastructure acting under contract.</li>
        </ul>
      </PageSection>

      <PageSection title="4. KYC & compliance documents">
        <p>
          Seller KYC documents and product compliance certificates are stored privately and are
          never publicly linkable; access is role-gated and document links are signed and
          expiring. Buyer data involved in compliance checks is retained as long as law requires.
        </p>
      </PageSection>

      <PageSection title="5. Retention">
        <p>
          Order, invoice and customs records are retained per Indian tax and export law
          requirements. Account data is kept while your account is active; you may request deletion
          of what is not legally required to be kept.
        </p>
      </PageSection>

      <PageSection title="6. Your rights">
        <p>
          You can access, correct or request deletion of your personal data, and withdraw
          consent for marketing (transactional order emails are necessary to fulfil your orders).
          Email <a href="mailto:indikartzsupport@gmail.com">indikartzsupport@gmail.com</a> and we
          will respond within a reasonable period.
        </p>
      </PageSection>

      <PageSection title="7. Security">
        <p>
          HttpOnly session cookies, role-based access control, rate limiting, signed private
          document links, append-only operator audit logs and webhook signature verification are
          in place. No system is perfectly secure; report concerns to the support email.
        </p>
      </PageSection>

      <PageSection title="8. Changes">
        <p>
          We will post changes on this page with a revised date. Material changes affecting how we
          use existing data will be communicated by email where we hold one.
        </p>
      </PageSection>
    </StaticPage>
  )
}
