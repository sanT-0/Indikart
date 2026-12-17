import type { Metadata } from 'next'
import Link from 'next/link'
import { StaticPage, PageSection } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Returns & refunds' }

const SUPPORT_EMAIL = 'indikartzsupport@gmail.com'

export default async function ReturnsPage() {
  const { t } = await getT()
  return (
    <StaticPage
      title={t('pages.returns.title')}
      intro={t('pages.returns.intro')}
    >
      <PageSection title="Eligibility">
        <ul>
          <li><strong>Defective, damaged or wrong item:</strong> eligible — report within 7 days of delivery with photos.</li>
          <li><strong>Change of mind:</strong> not eligible for export orders (cross-border return logistics are cost-prohibitive and most export goods are made-to-order). Domestic India orders may be eligible within 7 days, unopened and in original packaging, subject to seller category rules.</li>
          <li><strong>Perishable, custom-made and hygiene-sealed goods</strong> (many Ayurveda and spice items): final sale unless defective.</li>
        </ul>
      </PageSection>

      <PageSection title="How to request">
        <ol>
          <li>Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with your order id, the item(s) and the reason (photos help).</li>
          <li>We review and approve or reject the request — you get the decision by email.</li>
          <li>Approved refunds are processed to the original payment method (or settled manually where the provider requires it). You receive a confirmation email once processed.</li>
        </ol>
      </PageSection>

      <PageSection title="Refund amounts">
        <ul>
          <li>Defective/damaged/wrong item: full refund of the item price; shipping refunds depend on who caused the issue.</li>
          <li>Partial refunds (e.g. one unit of a multi-unit order) reduce only the affected order line.</li>
          <li>Refunds reduce the order&apos;s financial record and are visible in your order history and invoices.</li>
        </ul>
      </PageSection>

      <PageSection title="Timelines">
        <p>
          Request review: within 2 business days. Processed refund: appears on your statement per
          your provider&apos;s timeline (typically 5–10 business days for cards, faster for UPI).
          Customs duties paid to the destination government are not refundable by us — we can
          provide documentation to support a claim with your customs authority.
        </p>
      </PageSection>

      <PageSection title="Exceptions & disputes">
        <p>
          If a shipment is logged lost or damaged in transit, the refund/claim process starts
          automatically from the exception record — you do not need to chase it. Disputes about a
          decision can be escalated by replying to the decision email; see the{' '}
          <Link href="/terms">terms of service</Link> for the dispute clause.
        </p>
      </PageSection>
    </StaticPage>
  )
}
