// English source of truth for the static-page body copy. Every other locale in
// this folder mirrors this structure exactly (see pages/types.ts).
import type { DictPages } from './types.ts'

export const enPages: DictPages = {
  about: {
    title: 'About Indikartz',
    intro: 'India’s verified exporters and artisans, connected to buyers worldwide — with honest landed-cost pricing.',
    sections: [
      {
        title: 'What we do',
        paragraphs: [
          'Indikartz connects India’s verified exporters, artisans and small manufacturers with buyers around the world — and with businesses inside India. One marketplace, two ways to buy: direct checkout for standard orders, and a request-for-quotation (RFQ) desk for bulk, custom or negotiated trade.',
          'Every product listing carries the details a cross-border buyer actually needs: HS code, unit of measure, minimum order quantity, export compliance status, destination availability and a landed-cost estimate in your currency before you commit.',
        ],
      },
      {
        title: 'How we work',
        items: [
          {
            label: 'Verified sellers.',
            text: 'Vendors complete KYC (GST certificate, PAN, cancelled cheque, signatory ID) that our operations team reviews before they can trade. Product-level export compliance is verified per destination country.',
          },
          {
            label: 'Two fulfilment models.',
            text: 'Marketplace orders ship from the vendor with tracking you can follow. Merchant-exporter orders are fulfilled by Indikartz itself, sourced from our supply network — one seller of record, one invoice, one point of accountability.',
          },
          {
            label: 'Honest pricing.',
            text: 'Prices show in Indian rupees and your display currency using a documented exchange-rate snapshot. Duties and taxes are estimates, clearly labelled as such — never guaranteed.',
          },
        ],
      },
      {
        title: 'What we sell',
        paragraphs: [
          'Heritage categories first: handicrafts (brassware, sheesham and rosewood art), textiles, spices & tea, Ayurveda and home decor — sourced from Indian makers, packed for export, documented for customs.',
        ],
      },
      {
        title: 'Talk to us',
        paragraphs: [
          'Questions about a product, an order or a bulk requirement? Write to [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] — a human reads every message. Buyers with a business account can also raise an RFQ and receive quotations from the trade desk.',
        ],
      },
    ],
  },
  howItWorks: {
    title: 'How it works',
    intro: 'From browse to delivery: what buyers, sellers and the trade desk actually do.',
    sections: [
      {
        title: 'Buy as an individual',
        ordered: true,
        items: [
          {
            text: 'Browse the catalogue and open a product. The page shows unit price, MOQ, tiers, and a landed-cost estimate for your destination.',
          },
          {
            text: 'Add to bag and go to checkout. Enter your address — the estimate recalculates with real shipping, handling, duty estimate and tax.',
          },
          {
            text: 'Pay and confirm. You get an order id you can track any time with your email on the order-tracking page.',
          },
        ],
      },
      {
        title: 'Buy as a business',
        ordered: true,
        items: [
          {
            text: 'Create an account and add your business profile. Once approved you unlock wholesale tier pricing and the RFQ desk.',
          },
          {
            text: 'For bulk or custom requirements, raise an RFQ: product, quantity, destination and any specs. The trade desk routes it to verified exporters and you receive quotations (versioned, with INR-frozen terms).',
          },
          {
            text: 'Accept a quotation — it converts into an order with the agreed terms locked in. Track shipments and documents from your account.',
          },
        ],
        paragraphs: [
          'Start from [[the catalogue|/products]] or the product page’s “Request a quote” action.',
        ],
      },
      {
        title: 'What happens after you order',
        ordered: true,
        items: [
          {
            label: 'Confirmation.',
            text: 'Order snapshot freezes price, FX rate and terms — later edits never change your historical order.',
          },
          {
            label: 'Export processing.',
            text: 'Our ops team completes the document checklist (commercial invoice, packing list, certificate of origin where required) and clears customs.',
          },
          {
            label: 'Dispatch & tracking.',
            text: 'Every shipment gets a carrier, tracking number and an event timeline you can follow from your account or the order-tracking page.',
          },
          {
            label: 'Delivery & documents.',
            text: 'Invoices and packing lists are downloadable as PDFs from your order page.',
          },
        ],
      },
      {
        title: 'Returns and refunds',
        paragraphs: [
          'Refunds follow a documented request → approve → process flow; processed refunds reduce your order’s financials and are emailed to you. See the [[returns page|/returns]] for the details.',
        ],
      },
    ],
  },
  exportShipping: {
    title: 'Export & shipping',
    intro: 'Destinations, landed-cost estimates, export documentation, tracking and exceptions.',
    sections: [
      {
        title: 'Destinations',
        paragraphs: [
          'We ship across India (domestic) and to our active export destinations. Each product page shows availability for your selected destination; some products are restricted in some countries until compliance verification is complete for that lane.',
        ],
      },
      {
        title: 'Landed-cost estimates',
        paragraphs: [
          'Before you order, the estimate on the product and in your bag breaks down:',
          'Customs authorities in the destination country decide final duties. We prepare honest documentation (HS codes, commercial invoice, packing list) so clearance is smooth, but we cannot prepay or guarantee another government’s charges.',
        ],
        items: [
          { text: 'Product subtotal at your resolved price (tier → wholesale → retail)' },
          { text: 'Shipping and handling for the destination' },
          { text: 'Duty estimate and tax — clearly marked as estimates, never guaranteed' },
          { text: 'Display-currency conversion using the frozen FX snapshot for your order' },
        ],
      },
      {
        title: 'Export documentation',
        paragraphs: [
          'Every export order moves through a documented checklist — commercial invoice, packing list and certificate of origin where the category or destination requires it — with customs status tracked per order. Your invoice and packing list PDFs are downloadable from your order page once processing advances.',
        ],
      },
      {
        title: 'Tracking',
        paragraphs: [
          'Shipments carry a carrier, tracking number and an event timeline (packed → shipped → in transit → out for delivery → delivered). Track any order with its id and the checkout email on the [[order tracking page|/order]]; business buyers see the same timelines plus shipment exceptions from their account.',
        ],
      },
      {
        title: 'Exceptions',
        paragraphs: [
          'Delays, damage, loss or customs holds are logged as exceptions on the shipment. Our ops team works each one to resolution; you will see the resolution note on the tracking timeline, and material disruptions are communicated by email.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contact',
    intro: 'A human reads every message. Orders, bulk requirements, business accounts and vendor onboarding.',
    sections: [
      {
        title: 'Write to us',
        paragraphs: [
          'Email [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] — a human reads every message. Include your order id (if any) and we will come back to you quickly.',
        ],
      },
      {
        title: 'What we can help with',
        items: [
          {
            label: 'Orders & tracking:',
            text: 'shipment status, delays, delivery exceptions, document copies.',
          },
          {
            label: 'Bulk & custom:',
            text: 'raise an [[RFQ|/products]] from any product page, or email us and the trade desk will route it.',
          },
          {
            label: 'Business accounts:',
            text: 'wholesale tier approval, business profile verification, invoice/GST questions.',
          },
          {
            label: 'Refunds:',
            text: 'start from your order page or email us; refunds follow the documented request → approve → process flow.',
          },
          {
            label: 'Selling:',
            text: 'vendor onboarding (KYC, categories, export compliance) — email us from your business address.',
          },
        ],
      },
      {
        title: 'Response times',
        paragraphs: [
          'We aim to respond within one business day. Export documentation and customs questions during processing windows may take a little longer; order-related email is answered in the order of receipt.',
        ],
      },
      {
        title: 'Registered details',
        paragraphs: [
          'The legal seller name, address, GSTIN and IEC shown on your invoice are the registered details of record for your order; they appear on the commercial invoice and GST/tax invoice PDFs downloadable from your order page.',
        ],
      },
    ],
  },
  faq: {
    title: 'FAQ',
    intro: 'Quick answers on orders, pricing, shipping, customs, payments and accounts.',
    sections: [
      {
        title: 'Orders & pricing',
        qa: [
          {
            q: 'Why does the price differ between the product page and checkout?',
            a: 'The product page shows your display-currency estimate; checkout recalculates with the real shipping, handling, duty estimate and tax for your address. Your order freezes the price and FX rate at placement — later changes never alter a placed order.',
          },
          {
            q: 'What is MOQ?',
            a: 'Minimum order quantity — the smallest number of units a seller accepts per order for that product. It is shown on every product page.',
          },
          {
            q: 'Can I negotiate or buy in bulk?',
            a: 'Yes. Business accounts can raise an RFQ (request for quotation) from any product page; the trade desk routes it to verified exporters and you receive versioned quotations you can accept into an order.',
          },
        ],
      },
      {
        title: 'Shipping & customs',
        qa: [
          {
            q: 'How long does delivery take?',
            a: 'Each product and destination shows estimated delivery days. Export legs typically take longer than domestic; the estimate on checkout uses the live shipping rule for your destination.',
          },
          {
            q: 'Will I pay customs duties?',
            a: 'Duties are set by the destination country. We show a clearly-labelled estimate at checkout and prepare complete documentation (HS code, commercial invoice, packing list) to keep clearance smooth — but we cannot guarantee or prepay another government’s charges.',
          },
          {
            q: 'Can I track my shipment?',
            a: 'Yes. Every order has a tracking page (order id + your email) with the carrier, tracking number and a full event timeline, including any exceptions and their resolutions.',
          },
        ],
      },
      {
        title: 'Payments & refunds',
        qa: [
          {
            q: 'Which payment methods work?',
            a: 'International cards and India UPI/cards/netbanking are being integrated; until a provider goes live, checkout uses the platform’s manual confirmation flow and you will be contacted for settlement details.',
          },
          {
            q: 'How do refunds work?',
            a: 'Refunds follow a documented request → approve → process flow. Once processed, the amount returns to your original payment method (or is settled manually where the provider requires), and you receive a confirmation email.',
          },
        ],
      },
      {
        title: 'Accounts',
        qa: [
          {
            q: 'Do I need an account to buy?',
            a: 'No — guest checkout works, and you can track any order with its id and checkout email. An account adds order history, invoices, RFQs and business-tier pricing.',
          },
          {
            q: 'What is a business account?',
            a: 'A verified buyer profile (company GSTIN and details) that unlocks wholesale tier pricing and the RFQ desk. Apply from your account page after registering.',
          },
        ],
      },
      {
        title: 'Still stuck?',
        paragraphs: [
          'Email [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] or read the [[export & shipping|/export-shipping]] and [[returns|/returns]] pages.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    intro: 'What we collect, why we use it, who sees it and your rights.',
    updated: 'Last updated: 17 December 2026.',
    sections: [
      {
        title: '1. What we collect',
        items: [
          {
            label: 'Account data:',
            text: 'name, email, phone, and (for business accounts) company name, GSTIN and address you provide.',
          },
          {
            label: 'Order data:',
            text: 'shipping/billing addresses, order contents, prices, currency and FX snapshot, payment references (never full card numbers — payment providers handle card data).',
          },
          {
            label: 'Usage data:',
            text: 'basic server logs (IP, user agent, timestamps) used for abuse prevention and rate limiting.',
          },
          {
            label: 'Communication data:',
            text: 'emails you send to support and the notification emails we send you.',
          },
        ],
      },
      {
        title: '2. Why we use it',
        items: [
          { text: 'To fulfil orders: processing, export documentation, shipping, delivery and after-sales.' },
          { text: 'To invoice correctly (GST/tax invoices for India, commercial invoices for export).' },
          {
            text: 'To prevent fraud and abuse (rate limiting, webhook signature verification, audit logs of operator actions).',
          },
          {
            text: 'To send transactional email: order confirmations, dispatch/delivery updates, refund notices, RFQ and quotation messages.',
          },
        ],
        paragraphs: ['We do not sell your personal data.'],
      },
      {
        title: '3. Who sees it',
        items: [
          {
            label: 'Sellers:',
            text: 'for marketplace orders, the relevant vendor sees your name, address and order contents to fulfil. Merchant-exporter orders are fulfilled by Indikartz; supplier details stay internal.',
          },
          {
            label: 'Logistics & customs:',
            text: 'carrier and customs authorities receive the address, contents and value needed for cross-border movement.',
          },
          {
            label: 'Payment providers:',
            text: 'the amount and order reference needed to take payment.',
          },
          {
            label: 'Service providers:',
            text: 'hosting, email delivery and search infrastructure acting under contract.',
          },
        ],
      },
      {
        title: '4. KYC & compliance documents',
        paragraphs: [
          'Seller KYC documents and product compliance certificates are stored privately and are never publicly linkable; access is role-gated and document links are signed and expiring. Buyer data involved in compliance checks is retained as long as law requires.',
        ],
      },
      {
        title: '5. Retention',
        paragraphs: [
          'Order, invoice and customs records are retained per Indian tax and export law requirements. Account data is kept while your account is active; you may request deletion of what is not legally required to be kept.',
        ],
      },
      {
        title: '6. Your rights',
        paragraphs: [
          'You can access, correct or request deletion of your personal data, and withdraw consent for marketing (transactional order emails are necessary to fulfil your orders). Email [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] and we will respond within a reasonable period.',
        ],
      },
      {
        title: '7. Security',
        paragraphs: [
          'HttpOnly session cookies, role-based access control, rate limiting, signed private document links, append-only operator audit logs and webhook signature verification are in place. No system is perfectly secure; report concerns to the support email.',
        ],
      },
      {
        title: '8. Changes',
        paragraphs: [
          'We will post changes on this page with a revised date. Material changes affecting how we use existing data will be communicated by email where we hold one.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of service',
    intro: 'The rules for using Indikartz as a buyer, seller or supplier.',
    updated: 'Last updated: 17 December 2026.',
    sections: [
      {
        title: '1. About these terms',
        paragraphs: [
          'Indikartz is an export marketplace operated from India. These terms govern access to and use of the platform by buyers, vendors and suppliers. The registered seller of record for your order (Indikartz or the relevant vendor, depending on the fulfilment model shown on your invoice) is identified on the invoice PDF. By placing an order you accept these terms.',
        ],
      },
      {
        title: '2. Accounts',
        paragraphs: [
          'You must provide accurate registration information and keep it updated. Business accounts require verified company details. You are responsible for activity under your credentials. We may suspend accounts used for fraud, abuse or illegal trade.',
        ],
      },
      {
        title: '3. Orders & pricing',
        items: [
          {
            text: 'Product pages, cart and checkout show prices, MOQ, tier rules and landed-cost estimates. Estimates for duties/taxes are indicative and not guaranteed — destination customs authorities decide final charges.',
          },
          {
            text: 'When an order is placed, its price, currency and FX snapshot are frozen. Neither party may unilaterally change a placed order.',
          },
          {
            text: 'We may cancel an order (with full refund of amounts captured) for pricing errors, stock errors, compliance restrictions or suspected fraud; you will be notified.',
          },
          {
            text: 'RFQ quotations are versioned and time-bound; accepting a quotation converts it into an order on the frozen terms.',
          },
        ],
      },
      {
        title: '4. Payment',
        paragraphs: [
          'Payment is collected through the provider configured for your destination and currency. An order is confirmed when payment is captured (or, for cash-on-delivery where offered, when the obligation is settled per the delivery terms shown). Failed payments can be retried from your account or by contacting support.',
        ],
      },
      {
        title: '5. Shipping, customs & risk',
        items: [
          {
            text: 'Delivery windows are estimates. Export shipments depend on carriers and customs clearance outside our control.',
          },
          {
            text: 'You are responsible for providing a complete, correct shipping address and for any import permissions required in your country.',
          },
          {
            text: 'Exceptions (delay, damage, loss, customs hold) are logged and worked to resolution; material disruptions are communicated by email.',
          },
        ],
      },
      {
        title: '6. Refunds & cancellation',
        paragraphs: [
          'Refunds follow the documented request → approve → process flow and are returned to the original payment method where the provider supports it. Cancellation before dispatch is subject to the fulfilment stage; after dispatch, the returns policy applies.',
        ],
      },
      {
        title: '7. Acceptable use',
        paragraphs: [
          'No scraping, resale of platform data, attempts to circumvent rate limits or security controls, counterfeit or restricted goods, or trade in violation of applicable export-control and sanctions laws. Vendors must list only goods they are verified and licensed to export.',
        ],
      },
      {
        title: '8. Intellectual property',
        paragraphs: [
          'Platform software, branding and content belong to Indikartz. Product listings, images and descriptions provided by vendors remain the property of the respective sellers, who grant the platform the right to display them for trade.',
        ],
      },
      {
        title: '9. Liability',
        paragraphs: [
          'To the maximum extent permitted by law, our aggregate liability for any claim relating to an order is limited to the amount paid for that order. Nothing in these terms excludes liability that cannot be excluded by law.',
        ],
      },
      {
        title: '10. Governing law',
        paragraphs: [
          'These terms are governed by the laws of India, with exclusive jurisdiction of the courts at the seller’s registered place of business (shown on your invoice). Disputes with business buyers may first be referred to the support desk for good-faith resolution.',
        ],
      },
      {
        title: '11. Changes',
        paragraphs: [
          'We may update these terms; the revised date above reflects the current version. Continued use after changes constitutes acceptance. Questions: [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]].',
        ],
      },
    ],
  },
  returns: {
    title: 'Returns & refunds',
    intro: 'Eligibility, how to request a refund, amounts and timelines.',
    sections: [
      {
        title: 'Eligibility',
        items: [
          {
            label: 'Defective, damaged or wrong item:',
            text: 'eligible — report within 7 days of delivery with photos.',
          },
          {
            label: 'Change of mind:',
            text: 'not eligible for export orders (cross-border return logistics are cost-prohibitive and most export goods are made-to-order). Domestic India orders may be eligible within 7 days, unopened and in original packaging, subject to seller category rules.',
          },
          {
            label: 'Perishable, custom-made and hygiene-sealed goods',
            text: '(many Ayurveda and spice items): final sale unless defective.',
          },
        ],
      },
      {
        title: 'How to request',
        ordered: true,
        items: [
          {
            text: 'Email [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] with your order id, the item(s) and the reason (photos help).',
          },
          { text: 'We review and approve or reject the request — you get the decision by email.' },
          {
            text: 'Approved refunds are processed to the original payment method (or settled manually where the provider requires it). You receive a confirmation email once processed.',
          },
        ],
      },
      {
        title: 'Refund amounts',
        items: [
          {
            text: 'Defective/damaged/wrong item: full refund of the item price; shipping refunds depend on who caused the issue.',
          },
          {
            text: 'Partial refunds (e.g. one unit of a multi-unit order) reduce only the affected order line.',
          },
          {
            text: 'Refunds reduce the order’s financial record and are visible in your order history and invoices.',
          },
        ],
      },
      {
        title: 'Timelines',
        paragraphs: [
          'Request review: within 2 business days. Processed refund: appears on your statement per your provider’s timeline (typically 5–10 business days for cards, faster for UPI). Customs duties paid to the destination government are not refundable by us — we can provide documentation to support a claim with your customs authority.',
        ],
      },
      {
        title: 'Exceptions & disputes',
        paragraphs: [
          'If a shipment is logged lost or damaged in transit, the refund/claim process starts automatically from the exception record — you do not need to chase it. Disputes about a decision can be escalated by replying to the decision email; see the [[terms of service|/terms]] for the dispute clause.',
        ],
      },
    ],
  },
}
