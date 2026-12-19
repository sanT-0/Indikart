# Indikartz — Export Workflows

Reference for the export lifecycle: compliance verification → shipment creation
→ export operations → dispatch → delivery → payout. All steps are audited
(`admin_audit_log`) and the DB migrations are additive — existing orders,
vendors, products and payouts are preserved.

## 1. Compliance verification (before anything can export)

A product is exportable to a destination country only when
`product_country_availability.verification_status = 'verified'`. Admin sets this
via `POST /admin/compliance` (`verify_product` stamps
`product_export_compliance.verified_by/verified_at` and marks all the product's
country-availability rows verified; `set_country` allow/blocks a destination
with `restriction_reason`; `update_compliance` edits HS code/license and
**resets** verification until re-approved).

Checkout estimate (`POST /store/checkout/estimate`) gates on verification:
- unverified → `action` is not `checkout`; message: "awaiting destination
  compliance verification".
- blocked (`is_available = false`) → message: the `restriction_reason`.
- verified + allowed → `action: checkout` with landed-cost breakdown.

Catalog (`isProductAvailable`) hides non-verified rows from buyers.

## 2. Product compliance documents

Vendors attach private documents to products via
`POST /vendor/products` (`documents[]`, up to 10, base64, PDF/JPEG/PNG/WebP,
≤5 MB each, stored as `content_base64` with `file_key = private://product-document`).
Admins download via `GET /admin/compliance/documents/:docId`; anyone with a
valid signed link downloads via
`GET /private-documents/product-document/:id` (signed HMAC-SHA256, 7-day TTL,
`no-store`, `nosniff`).

## 3. Shipment creation

Marketplace orders (one or more vendors): the vendor accepts the order
(`POST /vendor/orders/:id/acceptance`, status `accepted`), then creates
shipments via `POST /vendor/orders/:id/shipment`:
- With `items[]` → new split shipment; remaining unshipped quantities enforced;
  duplicates rejected.
- Without `items[]` → legacy whole-order upsert (backward compatible).
- `shipment_id` → updates/delivers an existing shipment.

Each shipment carries `responsibility` (`vendor_managed | indikartz_managed |
combined`, default vendor-managed) and append-only tracking events
(`packed → shipped → in_transit → out_for_delivery → delivered`, source
`manual | provider_webhook`). Buyer tracking (`GET /store/order-status/:id?email=`)
and admin order detail show every shipment with items, events and exceptions.

## 4. Export operations (admin/ops)

`GET /admin/export-ops` is the queue. Per order: `export_operation` stage
(`awaiting → docs_approved → dispatched → delivered`), document checklist
(commercial invoice, packing list, COO, KYC), shipping instructions, customs
status, and `shipment_exception` rows (`delayed | damaged | lost | customs_hold`,
open/resolved).

Rules (`src/lib/export-operations.ts`):
- Docs approval requires a complete checklist.
- Dispatch/delivery blocked while exceptions are open.
- Stage transitions are step-by-step; each transition records an
  `order_status_history` row (scope `export`/`shipment`) and an audit row.

Ops actions on `POST /admin/export-ops/:orderId`: `checklist`, `details`,
`status`, `exception-open`, `exception-resolve`. Document checklist items link
to the existing pdfkit endpoints (`GET /admin/orders/:id/documents?kind=...`).

## 5. Supplier purchasing (merchant-exporter model)

Admin creates `supplier_purchase_order` (`draft → sent → confirmed | rejected |
cancelled`, `confirmed → ready → dispatched`, `dispatched → received` only via
goods receipt). Supplier confirms/rejects/marks ready/dispatches and uploads
invoice/QC documents in the supplier portal (`POST /supplier/purchase-orders/:id`,
`POST /supplier/purchase-orders/:id/documents`).

Admin records goods receipt (`POST /admin/orders/:id/goods-receipts`): posts
`supplier_cost` as `order_expense`, syncs PO totals, recomputes
`merchant_order_finance` (revenue − supplier cost − freight/handling/other −
refunds → `gross_margin`, `margin_pct`). Indikartz remains the invoice seller;
no marketplace commission applies.

## 6. Dispatch feed (Phase 8)

When a supplier PO moves to `dispatched` (supplier portal or admin), every
shipment for the order gets an `in_transit` tracking event
(source `provider_webhook`, note `Supplier PO <number> dispatched`) plus an
`order_status_history` row (scope `shipment`). Buyer tracking and admin order
detail surface it immediately — the buyer sees dispatch before Indikartz
takes physical custody.

## 7. Delivery → payout

`POST /admin/payouts/run` settles vendor lines only when delivered shipments
cover the full quantity (deduped by line item; legacy shipments with no item
rows fall back to whole-order coverage). One `vendor_payout` per vendor:
commission = `commission_rate` %, TDS = 1% (u/s 194-O), net = gross − commission
− TDS. Idempotent on rerun. Merchant-exporter orders skip the payout run.

## Data model (additive tables)

`vendor_shipment` (+ responsibility), `vendor_shipment_item`, `vendor_shipment_event`,
`export_operation`, `shipment_exception`, `product_country_availability`
(+ verification_status/verified_by/verified_at), `product_export_compliance`
(+ verified_by/verified_at), `vendor_kyc_document` (+ content_base64),
`product_document` (+ content_base64), `payment_record`, `payment_webhook_event`,
`product_review`, `support_ticket`, `support_ticket_message`, `order_refund`,
`order_refund_item`, `merchant_order_finance`, `payout_ledger` (+ business model),
`admin_audit_log`, `notification_outbox`.

## Providers (not yet live)

Shipment and payment providers default to deterministic `manual` drivers. Live
Shiprocket/ClickPost (shipment) and Stripe/Razorpay (payment) adapters slot in
behind the same driver interfaces when the owner supplies credentials; webhook
signature verification and the idempotency ledger are already implemented and
tested with signed fixtures.
