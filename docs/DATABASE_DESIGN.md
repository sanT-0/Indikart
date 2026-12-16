# Indikartz — Database Design

Date: 2026-12-15
Status: target schema (additive migrations only; existing data preserved).

Conventions:
- New tables live in custom Medusa modules (MikroORM migrations, same pattern as `packages/medusa/src/modules/*`), timestamped columns `created_at`, `updated_at`, nullable `deleted_at`.
- IDs: text prefixed per entity (e.g. `rfq_...`, `quo_...`), matching existing modules.
- Money: **bigint integer minor units** (paise/cents) + ISO-4217 `currency_code char(3)`. Never floating point.
- Exchange rates: `numeric(18,6)`, snapshotted on the order at order creation.
- Existing Medusa core tables (customer, cart, order, order_line_item, product, product_variant, price, inventory_level, address) are **not** altered. Extensions use 1:1 side tables or links.
- Standard indexes: every FK column, every `status`, `(order_id)`, `(product_id)`, `(customer_id)`, `(vendor_id)`, `(supplier_id)`, `(country_code)`.

---

## 1. Existing custom tables (keep)

| Module | Tables | Use after Indikartz build |
|---|---|---|
| vendor | `vendor`, `vendor_application`, `vendor_bank_account`, `vendor_capability`, `vendor_kyc`, `vendor_kyc_document`, `vendor_shipping_profile`, `vendor_shipping_method`, `vendor_rating` | Keep; add pricing columns/metadata only via new tables; extend vendor with `can_sell_marketplace`, `can_supply_merchant` flags (additive) |
| export-compliance | `hs_code`, `commercial_invoice`, `packing_list`, `certificate_of_origin`, `shipping_bill`, `brc_firc`, `export_license`, `reconciliation`, `tds_record` | Keep; wire into export-ops workflow; document workflow tracked in new `export_document` |
| shipping | `shipping_zone`, `shipping_rate`, `shipment`, `tracking_event` | Wire; extend with shipment items/responsibility |
| payout | `payout_ledger`, `vendor_payout` | Marketplace settlements (extend with refund adjustments) |
| admin_audit | `admin_audit_log` | Central audit log; add new actions |
| product-extension | `product_export_compliance`, `product_domestic_compliance` | Keep; new catalogue fields in new tables below |

Existing relations: `product-vendor` link, product→export/domestic compliance links, Medusa core customer/order/product/cart.

---

## 2. Identity and buyer profiles

### `buyer_profile` (1:1 with Medusa customer)
| Column | Type | Notes |
|---|---|---|
| id | text pk | prefix `bprof_` |
| customer_id | text unique fk customer(id) on delete cascade | |
| buyer_type | text | `individual` \| `business` |
| phone | text null | |
| preferred_country | char(2) null | |
| preferred_currency | char(3) null | |
| created_at / updated_at | timestamptz | |

### `business_profile` (1:1 with customer; only for business buyers)
| Column | Type | Notes |
|---|---|---|
| id | text pk | |
| customer_id | text unique fk customer(id) | |
| company_name | text | required |
| business_type | text null | retailer / wholesaler / distributor / other |
| registration_number | text null | company reg no |
| tax_id | text null | VAT / EIN / GST / TRN |
| country_code | char(2) | |
| website | text null | |
| contact_name / contact_phone | text null | |
| verified | boolean default false | verification required for wholesale tier + RFQ |
| verified_by | text null fk user(id) | |
| verified_at | timestamptz null | |
| created_at / updated_at | timestamptz | |

Addresses: reuse Medusa core customer address records where available; add `buyer_address` only if core address table is insufficient (keep choice open during phase 1; prefer core customer addresses + `company` field so checkout keeps working). Default shipping/billing flags live there.

---

## 3. Catalogue extensions

### `category`
`id` pk, `parent_id` fk category(id) null, `name`, `slug` unique, `description` null, `image_url` null, `sort_order` int default 0, `is_active` bool default true, timestamps. Unique index `(parent_id, slug)`.

### `product_category_link`
`product_id` fk product(id), `category_id` fk category(id), pk `(product_id, category_id)`. Replaces the metadata category string over time (backfill from existing product metadata during migration; keep string for sample fallback only).

### `unit_of_measure` (admin-configurable)
`code` pk (e.g. `piece`, `packet`, `box`, `carton`, `kg`, `gram`, `litre`, `set`, `metre`), `name`, `symbol` null, `is_active` bool, `sort_order` int.

### `product_extension` (1:1 with product; prefix `pext_`)
| Column | Type | Notes |
|---|---|---|
| product_id | text unique | |
| unit_code | text fk unit_of_measure | default `piece` |
| moq | int default 1 | minimum order qty |
| max_qty_per_order | int null | |
| weight_grams | int null | shipping calc |
| length_mm / width_mm / height_mm | int null | shipping/export docs |
| packaging_type | text null | packet / box / carton / crate... |
| packaging_notes | text null | |
| rfq_only | boolean default false | never direct checkout |
| rfq_required_above | int null | per-product cut-off (null = never) |
| negotiated_pricing_allowed | boolean default true | |
| shelf_life_days | int null | food |
| storage_instructions | text null | |
| is_exportable | boolean default true | overrides/aligns with export-compliance row |

### `product_country_availability`
`id` pk, `product_id` fk, `country_code` char(2) fk country(code), `is_available` bool, `restriction_reason` text null, `lead_days` int null, `min_price_override` null?, `updated_by` text null, timestamps. Unique `(product_id, country_code)`.

### `product_document`
`id` pk, `product_id` fk, `vendor_id` fk vendor null, `kind` (certificate / lab_report / fssai / ayush / export_license / other), `file_key` text, `file_name`, `mime_type`, `size_bytes` int, `is_private` bool default true, `uploaded_by` text, `created_at`.

---

## 4. Pricing engine

### `price_rule`
| Column | Type | Notes |
|---|---|---|
| id | text pk | |
| product_id | text fk product | |
| variant_id | text fk product_variant null | null = all variants |
| vendor_id | text fk vendor | denormalised for vendor query |
| kind | text | `wholesale` \| `tier` (retail stays in Medusa `price` table) |
| buyer_type | text | `all` \| `business` |
| min_qty | int | >= 1 |
| max_qty | int null | null = open ended; check max >= min |
| unit_price | bigint | minor units |
| currency_code | char(3) | |
| valid_from / valid_until | timestamptz null | |
| is_active | boolean default true | |
| created_by / updated_by | text | |
| timestamps | | |

Constraint: `kind='wholesale'` typically `min_qty=1..moq-1` or `1..null` with `buyer_type='business'`; `kind='tier'` requires contiguous ranges validated by service. Price resolution: highest `min_qty <= qty` match (tier > wholesale > retail); ties broken by most recent update. Every rule change writes an audit row (`price_rule.create/update/delete`) storing before/after.

### `pricing_policy` (platform settings)
`key` pk text, `value` jsonb, `updated_by`, `updated_at`.
Keys: `tiers_enabled`, `tier_max_count`, `min_tier_qty`, `max_discount_pct`, `negotiated_pricing_enabled`, `business_discount_requires_verification`, `rfq_default_rules` (defaults only — product/vendor rules win).

### `vendor_pricing_policy` (per-vendor admin limits)
`vendor_id` fk pk, `max_discount_pct` numeric null, `can_offer_tiers` bool, `can_offer_rfq` bool, `can_negotiate` bool, `tier_max_count` int null, `updated_by`, `updated_at`.

---

## 5. Orders and business models

### `order_business_model` (1:1 with order; prefix `obm_`)
| Column | Type | Notes |
|---|---|---|
| id | pk | |
| order_id | text unique fk order(id) | |
| model | text | `marketplace` \| `merchant_exporter` |
| status | text | `assigned` \| `locked` |
| assigned_by | text | user id |
| assigned_at | timestamptz | |
| locked_by / locked_at | text / timestamptz null | set at approval stage |
| change_reason | text null | |
| previous_model | text null | |

### `order_model_history`
`id` pk, `order_id` fk, `from_model` text null, `to_model` text, `reason` text, `changed_by` text, `changed_at` timestamptz. Immutable history; also mirrored in `admin_audit_log` (`order.model.assign`, `order.model.change`).

### `order_line_extension`
`order_line_item_id` unique fk, `product_id`, `variant_id`, `vendor_id`, `price_rule_id` null, `unit_code`, `unit_label`, `original_qty_requested` null, `hs_code`, `gst_rate` numeric null, `country_of_origin` char(2), `weight_grams` null, `packaging_type` null, `price_snapshot` jsonb (rule details), timestamps. Preserves what was sold even if the product/price changes later.

### `order_finance`
`order_id` unique fk, `business_model` text null, `currency_code` char(3), `base_currency` char(3) default `INR`, `exchange_rate` numeric(18,6), `rate_source` text, `rate_captured_at` timestamptz, `product_total` bigint, `shipping_total` bigint, `handling_total` bigint, `tax_total` bigint, `duty_estimate` bigint null, `platform_fee` bigint default 0, `grand_total` bigint, `seller_type` text (`vendor` \| `indikartz`), `settlement_responsibility` text (`vendor` \| `indikartz`), timestamps.

### `order_status_history`
`id` pk, `order_id` fk, `scope` text (`order` \| `shipment` \| `payment` \| `export`), `status` text, `note` text null, `changed_by` text null, `created_at`. Append-only.

### `order_note`
`id` pk, `order_id`, `author_id`, `body`, `internal` bool default true, `created_at`.

### `order_expense` (merchant-exporter and optionally marketplace fees)
`id` pk, `order_id` fk, `purchase_order_id` fk supplier_purchase_order null, `kind` text (`supplier_cost` \| `freight` \| `handling` \| `platform_fee` \| `tax` \| `duty` \| `other`), `amount` bigint, `currency_code` char(3), `description` text null, `incurred_at` timestamptz null, `created_by`, timestamps.

### `merchant_order_finance` (1:1; only merchant_exporter orders)
`order_id` unique fk, `currency_code`, `revenue` bigint, `supplier_cost` bigint default 0, `shipping_expense` bigint default 0, `handling_expense` bigint default 0, `other_expenses` bigint default 0, `refunds` bigint default 0, `adjustments` bigint default 0, `gross_margin` bigint, `margin_pct` numeric(8,4), `computed_at`, `snapshot` jsonb. Recomputed by service from `order_finance`, `supplier_purchase_order`, `order_expense`, `refund`; never derived from marketplace commission.

### `order_document`
`id` pk, `order_id` fk, `kind` (`gst_invoice` \| `commercial_invoice` \| `packing_list` \| `coo` \| `shipping_bill` \| `brc_firc` \| `customs_declaration` \| `other`), `status` (`draft` \| `generated` \| `approved` \| `submitted` \| `final` \| `rejected`), `number` text null, `file_key` text null (regenerated on demand if null), `generated_by` text null, `reviewed_by` text null, `reviewed_at` null, `metadata` jsonb null, timestamps. Works with existing `commercial_invoice` / `packing_list` tables (their IDs referenced in `metadata` or file_key).

---

## 6. RFQ and quotation

### `rfq`
`id` pk (prefix `rfq_`), `number` text unique (e.g. `RFQ/2026-27/000001`), `customer_id` text null fk customer, `guest_email` text null, `buyer_type` text (`individual` \| `business`), `business_profile_id` text null, `contact_name` text, `status` (`submitted` \| `in_review` \| `quoted` \| `negotiating` \| `accepted` \| `rejected` \| `expired` \| `converted` \| `cancelled`), `destination_country` char(2), `postal_code` text null, `preferred_delivery_date` date null, `packaging_requirements` text null, `notes` text null, `currency_code` char(3) null, `assigned_vendor_id` text null fk vendor, `assigned_user_id` text null fk user, `converted_order_id` text null fk order(id), `expires_at` timestamptz null, timestamps.

### `rfq_item`
`id` pk, `rfq_id` fk, `product_id` fk null, `variant_id` fk null, `title` text (denormalised), `quantity` numeric(16,3), `unit_code` text, `target_unit_price` bigint null, `notes` text null.

### `rfq_attachment`
`id` pk, `rfq_id` fk, `file_key` text (private storage), `original_name`, `mime_type`, `size_bytes`, `uploaded_by` text null, `created_at`.

### `quotation`
`id` pk (`quo_`), `rfq_id` fk, `version` int, `status` (`draft` \| `sent` \| `revised` \| `accepted` \| `rejected` \| `expired` \| `superseded`), `currency_code` char(3), `incoterms` text null, `delivery_estimate_days` int null, `delivery_estimate_text` text null, `valid_until` date, `subtotal` bigint, `shipping_estimate` bigint default 0, `handling_estimate` bigint default 0, `tax_estimate` bigint default 0, `duty_estimate` bigint default 0, `total` bigint, `terms` text null, `notes` text null, `created_by_type` text (`vendor` \| `user`), `created_by_id` text, `sent_at` timestamptz null, `accepted_at` / `rejected_at` timestamptz null, `accepted_by` text null, `supersedes_id` text null fk quotation, `converted_order_id` text null, timestamps. Unique `(rfq_id, version)`.

### `quotation_item`
`id` pk, `quotation_id` fk, `rfq_item_id` fk null, `product_id` null, `variant_id` null, `description` text, `quantity` numeric(16,3), `unit_code` text, `unit_price` bigint, `line_total` bigint.

### `quotation_event`
`id` pk, `quotation_id` fk, `type` (`created` \| `sent` \| `revised` \| `accepted` \| `rejected` \| `expired`), `actor_type` (`vendor` \| `user` \| `customer` \| `system`), `actor_id` text, `note` text null, `created_at`.

---

## 7. Supplier and merchant-exporter purchasing

### `supplier`
`id` pk (`sup_`), `company_name`, `contact_name`, `email` unique, `phone`, `pan` null, `gstin` null, `address`, `city`, `state`, `country_code` default `IN`, `postal_code` null, `status` (`pending` \| `active` \| `inactive`), `verified_at` null, `verified_by` null, `linked_vendor_id` text null fk vendor (when supplier is also a vendor), `created_by`, timestamps.

### `supplier_account`
`id` pk, `supplier_id` fk, `auth_identity_id` text unique, `email`, `created_at`. Mirrors how vendor auth identities are linked; supplier actor authenticated through Medusa auth with this mapping.

### `supplier_purchase_order`
`id` pk (`spo_`), `number` text unique (`PO/2026-27/000001`), `order_id` fk order, `supplier_id` fk, `status` (`draft` \| `sent` \| `confirmed` \| `rejected` \| `ready` \| `dispatched` \| `received` \| `cancelled`), `currency_code` char(3) default `INR`, `subtotal` bigint, `shipping_cost` bigint default 0, `tax_total` bigint default 0, `total` bigint, `expected_delivery_date` date null, `payment_terms` text null, `notes` text null, `confirmed_at` null, `created_by` text, timestamps.

### `supplier_purchase_item`
`id` pk, `purchase_order_id` fk, `product_id` null, `variant_id` null, `description` text, `quantity` numeric(16,3), `unit_code` text, `unit_cost` bigint, `line_total` bigint, `received_qty` numeric(16,3) default 0.

### `supplier_po_document`
`id` pk, `purchase_order_id` fk, `kind` (`quote` \| `invoice` \| `packing_list` \| `qc_report` \| `other`), `file_key` text (private), `original_name`, `mime_type`, `size_bytes`, `uploaded_by`, `created_at`.

### `goods_receipt`
`id` pk, `purchase_order_id` fk, `received_at` timestamptz, `received_by` text, `quality_status` (`pending` \| `passed` \| `partial` \| `failed`), `notes` text null, `created_at`.

---

## 8. Shipping

Reuse `shipping_zone`, `shipping_rate`, `shipment`, `tracking_event`; add/extend:

### `shipment_extension` (if existing `shipment` lacks fields; else add columns to `shipment`)
Additive columns on `shipment`: `responsibility` (`vendor_managed` \| `indikartz_managed` \| `combined`), `vendor_id` text null, `business_model` text null, `from_country` char(2), `to_country` char(2), `to_postal_code` text null, `provider` text null, `service` text null, `label_file_key` text null, `estimated_delivery_from` date null, `estimated_delivery_to` date null, `shipped_at` / `delivered_at` timestamptz null, `exception_type` text null (`delayed` \| `damaged` \| `lost` \| `customs_hold` \| `returned`), `exception_note` text null, `exception_resolved_at` null.

### `shipment_item`
`id` pk, `shipment_id` fk, `order_line_item_id` fk, `quantity` numeric(16,3). One order can have many shipments (possibly per vendor, possibly split).

### `shipment_event`
`id` pk, `shipment_id` fk, `status` text, `location` text null, `note` text null, `source` (`manual` \| `provider_webhook`), `created_at`. (May coexist with existing `tracking_event`; consolidate during phase 6 — prefer existing `tracking_event` if it already stores status/location/time and just add `source`.)

### `country_shipping_rule`
`id` pk, `country_code` char(2) fk, `vendor_id` null, `product_id` null, `business_model` text null (`marketplace` \| `merchant_exporter`), `is_allowed` bool default true, `handling_fee` bigint default 0, `min_days` int null, `max_days` int null, `blocked_reason` text null, `updated_by`, timestamps.

---

## 9. Refunds and marketplace settlement extensions

### `refund`
`id` pk (`ref_`), `order_id` fk, `business_model` text, `amount` bigint, `currency_code` char(3), `reason` text, `kind` (`full` \| `partial`), `status` (`requested` \| `approved` \| `rejected` \| `processing` \| `processed` \| `failed`), `requested_by_type` (`customer` \| `vendor` \| `user`), `requested_by_id` text, `approved_by` text null, `approved_at` null, `provider` text null, `provider_refund_ref` text null, `processed_at` null, `restock` bool default false, `notes` text null, timestamps.
`refund_item`: `id`, `refund_id` fk, `order_line_item_id` fk, `quantity` numeric(16,3), `amount` bigint.

### Marketplace ledger
Existing `payout_ledger` per vendor line already holds commission + TDS + net; extend additively: `order_id` (if absent), `currency_code`, `status` (`pending` \| `settled` \| `reversed`), `refund_id` null. Add `settlement_adjustment` (`id`, `vendor_id`, `payout_id` null, `amount` bigint signed, `reason`, `created_by`, `created_at`) for refunds/reversals.

## 10. Countries and currencies

### `country`
`code` char(2) pk, `name`, `currency_code` char(3), `dial_code` text null, `is_active` bool default true, `is_export_destination` bool default true, `postcode_regex` text null, `default_shipping_min_days` int null, `default_shipping_max_days` int null, `duty_display_text` text null, `sort_order` int default 0, `updated_by`, `updated_at`.
Seed: IN (domestic, kept), GB, US, CA, AE, AU. Admin can add more without code changes.

### `currency`
`code` char(3) pk, `name`, `symbol`, `rate_to_inr` numeric(18,6), `rate_source` text (`manual` \| `sync`), `rate_updated_at` timestamptz, `is_active` bool default true.
Seed: INR=1, USD, GBP, CAD, AED, AUD.

---

## 11. Notifications, reviews, support

### `notification_outbox`
`id` pk, `template` text, `to_email` text, `subject` text, `payload` jsonb, `status` (`queued` \| `sent` \| `failed`), `provider` text (`resend` \| `log`), `provider_message_id` text null, `error` text null, `attempts` int default 0, `created_at`, `sent_at` null. Unique dedupe key optional (`dedupe_key` text unique null).

### `review`
`id` pk, `product_id` fk, `order_id` fk null, `order_line_item_id` null, `customer_id` fk null, `guest_email` null, `rating` int check 1..5, `title` text null, `body` text, `status` (`pending` \| `approved` \| `rejected`), `moderated_by` null, `moderated_at` null, timestamps.

### `support_ticket`
`id` pk, `ticket_number` text unique, `customer_id` null, `email` text, `name` text null, `order_id` null, `subject`, `category` (`order` \| `delivery` \| `refund` \| `product` \| `account` \| `other`), `priority` (`low` \| `normal` \| `high`), `status` (`open` \| `pending` \| `resolved` \| `closed`), `assigned_to` text null fk user, `created_at`, `updated_at`.

### `support_message`
`id` pk, `ticket_id` fk, `author_type` (`customer` \| `guest` \| `support`), `author_id` text null, `body` text, `is_internal` bool default false, `created_at`.

---

## 12. Audit extension

`admin_audit_log` (existing) already has `actor_id, actor_email, role, action, entity, entity_id, details jsonb, created_at`. Extend usage only:
- Actions: `product.moderate`, `price_rule.create/update/delete`, `pricing_policy.update`, `category.*`, `country.*`, `currency.*`, `order.model.assign`, `order.model.change`, `rfq.assign`, `quote.send/revise`, `supplier.*`, `supplier_po.*`, `refund.*`, `payout.*`, `business.verify`, `role.change`.
- Add nullable `actor_type` column (`user` default, `vendor`, `supplier`, `customer`, `system`) to allow non-staff actions in the same log.

---

## 13. Migration order (additive only)

1. `taxonomy`: `country`, `currency`, `unit_of_measure` + seeds; backfill existing products' default unit.
2. `identity`: `buyer_profile`, `business_profile` (Medusa customer table untouched).
3. `catalog`: `category`, `product_category_link`, `product_extension`, `product_country_availability`, `product_document`; backfill category links from existing product metadata.
4. `pricing`: `price_rule`, `pricing_policy`, `vendor_pricing_policy`.
5. `orders`: `order_business_model`, `order_model_history`, `order_line_extension`, `order_finance`, `order_status_history`, `order_note`, `order_expense`, `merchant_order_finance`, `order_document`; backfill existing orders with `business_model = marketplace` (default, flagged for review) and `order_finance` snapshots from current order totals.
6. `rfq`: `rfq`, `rfq_item`, `rfq_attachment`, `quotation`, `quotation_item`, `quotation_event`.
7. `supplier`: `supplier`, `supplier_account`, `supplier_purchase_order`, `supplier_purchase_item`, `supplier_po_document`, `goods_receipt`.
8. `shipping` additions: shipment columns/table `shipment_item`, `shipment_event`/`tracking_event`, `country_shipping_rule`.
9. `finance`: `refund`, `refund_item`, ledger extensions, `settlement_adjustment`.
10. `engagement`: `notification_outbox`, `review`, `support_ticket`, `support_message`; `admin_audit_log.actor_type`.

Each migration ships with a forward-safe script; no column drops, no renames of existing columns. Data backfills are transaction-safe and idempotent.

---

## 14. Key constraints and integrity rules

- All monetary arithmetic in integer minor units; conversions/rounding at boundaries only, documented per provider (Stripe/Razorpay expect minor units).
- Unique: `buyer_profile.customer_id`, `business_profile.customer_id`, `product_extension.product_id`, `product_country_availability(product_id, country_code)`, `quotation(rfq_id, version)`, `order_business_model.order_id`, `order_finance.order_id`, `merchant_order_finance.order_id`, `rfq.number`, `supplier_purchase_order.number`, `support_ticket.ticket_number`.
- Check constraints: `review.rating between 1 and 5`, `price_rule.min_qty >= 1`, `max_qty is null or max_qty >= min_qty`, `moq >= 1`, positive `quantity`.
- Delete policy: financial/audit/ledger/RFQ/PO rows are never hard-deleted — use status changes; soft delete `deleted_at` only on catalogue and profile tables.
- Transaction boundaries: price resolution + order creation snapshot + `order_finance` in one transaction; quote acceptance + order conversion in one transaction; PO confirmation + cost posting in one transaction.
