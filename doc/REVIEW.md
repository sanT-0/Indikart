# Indikartz Code Review — Uncommitted Phase 7/8 Changes

Date: 2026-12-18
Scope: Current working-tree changes only (Phase 7 payments/email/notifications + Phase 8 hardening/pages/exports/reviews/tickets).

**What this change does:** Adds the Phase 7 live Stripe checkout (order → PaymentIntent → webhook → refunds), email notification outbox/dispatch and buyer/vendor/supplier notification centres, plus Phase 8 rate limiting, CSRF origin checks, public content pages, finance CSV exports, reviews, support tickets and an admin integration-status panel. Assumed load: a single Medusa backend with Postgres/Redis, modest B2B/B2C traffic (roughly 5–10 checkout starts/sec at peak, 50–100 webhook events/min), and tables that grow to tens of thousands of outbox/refund rows over a year.

## Must fix

### 1. Stripe start failure leaves the buyer with a paid-nothing order they cannot pay

`apps/storefront/app/checkout/page.tsx:229-249`

- **What this is:** `checkout()` completes the Medusa cart and creates the order, then `createStripePayment` is called in the same `try`; on failure the `catch` only sets `error`.
- **Problem:** The cart is already consumed server-side, but `order`/`pendingPayment` stay null and `reset()` is not called. The buyer sees the form again with a dead cart ID; resubmitting fails at `prepareCheckout`/`checkout`. Leaving the page also gives no way back: `/order/[id]` (`apps/storefront/app/order/[id]/page.tsx:115-122`) has no Pay button. Live DB order #17 has a `requires_payment` record with only "Order placed" history, matching this state.
- **Fix:** Once `placed` exists, treat the order as created: on Stripe-start failure either store `{order: placed, retry: true}` and let the buyer retry `createStripePayment`, and/or add a "Pay now" action on the order page that calls the existing resume path (`/store/checkout/stripe` already reuses the open intent).
- **If we skip it:** Any transient Stripe outage or 502 strands real buyers with unconsumable carts and unpaid orders; they must contact support to get a payment link.

### 2. Stripe checkout can overwrite a captured non-Stripe payment record

`packages/medusa/src/api/store/checkout/stripe/route.ts:58-71, 117-130`

- **What this is:** `existing` is picked as the Stripe record or the newest record of any provider; the "already completed" guard only fires when `existing.provider === "stripe"`.
- **Problem:** If an order has a `captured` manual/COD record (or a manual refunded record), the guard is skipped, `createIntent` runs, and the update branch rewrites that record's `provider` to `stripe`, `status` to `requires_payment`, and clears `captured_at`/`failure_reason`. A buyer who already paid manually can now be charged again via Stripe, and the manual payment history is erased.
- **Fix:** Check every active record (any provider) for terminal states (`captured`, `refunded`, `partially_refunded`) and return 409; never mutate a record whose `provider` differs from `"stripe"` — create a new record instead, and refuse to start payment when order status/payment already settled.
- **If we skip it:** Certain order states (manual marking, seeded/legacy records) allow double-charge and destroy the audit trail of the original payment.

### 3. Stripe intent creation has no idempotency key and races on concurrent starts

`packages/medusa/src/api/store/checkout/stripe/route.ts:58-93, 95-144`; `packages/medusa/src/lib/payment-providers.ts:133-139`

- **What this is:** Two concurrent POSTs (double click, retry, two tabs) both read the same pre-intent state and both call `paymentIntents.create` with no `idempotencyKey`.
- **Problem:** Both requests create live PaymentIntents. If `existing` was null, two records are inserted with different `provider_reference`s; if it was a pending record, the second update overwrites the first `provider_reference`/`client_secret`. A buyer who pays the first intent then submits a webhook for a `provider_reference` no longer stored on any record (webhook returns `matched: false`), leaving captured money unlinked; the stray second intent stays payable.
- **Fix:** Pass an idempotency key derived from order/record/amount into `stripe.paymentIntents.create(params, { idempotencyKey })`, and make the record claim atomic (conditional update/insert or lock) so only one intent per order+amount can be created; reuse an existing non-terminal intent instead of overwriting it.
- **If we skip it:** Double-clicks or retried requests on flaky networks create orphan PaymentIntents and can lose the link between captured money and the order.

### 4. Unpaid Stripe orders send "order confirmed" and notify vendors immediately

`packages/medusa/src/subscribers/order-placed.ts:95-110`; `packages/medusa/src/lib/order-snapshots.ts:217` → `packages/medusa/src/lib/business-models.ts:333-355`

- **What this is:** `order.placed` queues `order.confirmed` to the buyer and runs `captureOrderSnapshots` → `ensureOrderBusinessModel` → `notifyVendors`, which creates vendor acceptances and queues `order.vendor_action_required`.
- **Problem:** This subscriber cannot distinguish Stripe checkout orders (payment still `requires_payment`) from manual/COD orders. The buyer gets "Order #N confirmed" before paying, vendors are asked to accept/fulfil an unpaid order, and a failure later produces a contradictory "payment failed" email. Live DB order #19 has `order.confirmed` alongside `payment.failed`; order #17 is unpaid but announced.
- **Fix:** For Stripe-sourced orders, defer `order.confirmed` and vendor notifications until the `payment.captured` webhook (or send a distinct "payment pending" message if needed); keep immediate confirmation only for manual/COD, using the payment record source/status to decide.
- **If we skip it:** Vendors can start sourcing/shipping unpaid orders, and buyers receive false confirmation plus conflicting failure emails.

### 5. Pending or failed Stripe refunds are recorded as fully processed and reverse vendor ledgers

`packages/medusa/src/lib/payment-providers.ts:148-175`; `packages/medusa/src/api/admin/refunds/[id]/process/route.ts:51-62, 69-108, 123-142`

- **What this is:** The Stripe driver returns `status: "processed"` unconditionally; the process route ignores it, marks the refund `processed`, reverses payout ledgers, and queues the buyer's "refund processed" email. The normalizer also maps every `refund.updated`/`charge.refund.updated` event to `refund.processed` (`payment-providers.ts:297-300`), even when Stripe status is `pending`, `failed` or `canceled`.
- **Problem:** Stripe refunds can be `pending` (async methods) or later `failed` (e.g., insufficient balance/closed card); the system records them as complete and reverses vendor settlement immediately. A later `refund.failed` event is normalized to `ignored` (the type filter only matches updated/succeeded) or, if `refund.updated` with failed status, still marks local rows processed. Recovery requires manual ledger repair.
- **Fix:** Return Stripe's actual refund status from `driver.refund`; only mark the refund/ledger/email processed when Stripe reports `succeeded`. Normalize refund status in the webhook and handle `pending`/`failed` explicitly (leave refund pending or mark failed, do not set payment to refunded).
- **If we skip it:** Failed refunds look completed to finance and vendors, payouts are reversed for money that never left Stripe, and buyers are told refunds succeeded when they did not.

### 6. Refund webhook checks one refund amount against the full payment and never accumulates partial refunds

`packages/medusa/src/api/webhooks/payments/[provider]/route.ts:179-200`

- **What this is:** `refundedAmount = Number(event.amount)` is compared to `numVal(record.amount)`; each event is treated independently.
- **Problem:** Two partial refunds of 50% each both see 50% < 100%, so the payment record stays `partially_refunded` forever even after the full amount is refunded. Any refund event amount equal to the original payment marks it `refunded` even if the rest of the amount was a different refund. Status also flips unconditionally without verifying provider status (see #5).
- **Fix:** Sum processed refunds for the record (from local processed refund rows or provider refund list) and set `refunded` only when the cumulative refunded total ≥ payment amount; otherwise `partially_refunded`. Guard against reducing a terminal `refunded` status.
- **If we skip it:** Finance reports show orders permanently partially refunded after full refunds, and payment status mismatches the actual refund ledger.

### 7. Webhook idempotency is check-then-act; duplicates can double-process side effects and collide on a global event_id

`packages/medusa/src/api/webhooks/payments/[provider]/route.ts:57-85, 106-201, 205-214` (unique index `payment_webhook_event_event_id_unique` on `event_id` only)

- **What this is:** The handler reads an existing event row, applies all side effects (status history, payment updates, notifications), and only inserts the event row at the end; `recordEvent` updates `existingRow` when present.
- **Problem:** Concurrent duplicate deliveries both see no row and both process, writing duplicate status history and racing payment updates; the second insert then hits the unique constraint, the catch block retries `recordEvent("failed")`, that fails too, and the provider gets a 500. Also the unique index is on `event_id` alone, so event IDs are not scoped per provider.
- **Fix:** Claim the event first with insert (`status: "processing"`) and rely on a unique `(provider, event_id)` index, using `ON CONFLICT DO NOTHING`/catch as the duplicate no-op; mark `failed` on processing errors so retries can reprocess; treat failed rows as reprocessable only after clearing status.
- **If we skip it:** Provider retries after timeouts produce duplicate audit/status entries and transient 500s; at higher webhook concurrency, statuses and notifications can be applied out of order twice.

## Should fix

### 8. `processing` PaymentIntent is shown as a confirmed order and clears the cart

`apps/storefront/components/stripe-payment-form.tsx:107-120`; `apps/storefront/app/checkout/page.tsx:112-116, 124-139`

- **What this is:** `onPaid()` fires when Stripe returns `status === 'succeeded' || status === 'processing'`; the checkout page then renders the "Order confirmed" screen and calls `reset()`.
- **Problem:** With `automatic_payment_methods` enabled, async methods (bank debits, some UPI/wallet flows) return `processing`; funds are not confirmed and can still fail later. The buyer is told the order is confirmed and the cart is cleared, with no pending-payment explanation.
- **Fix:** Call `onPaid()` only for `succeeded`; for `processing` show a "Payment processing" state (do not claim confirmed) and link to the order page, leaving `order.confirmed` to the webhook.
- **If we skip it:** Async payment failures surface as a confirmed-then-failed surprise with no clear next step.

### 9. Refund webhook loads the entire refunds table on every delivery

`packages/medusa/src/api/webhooks/payments/[provider]/route.ts:181-188`

- **What this is:** `listOrderRefunds({})` fetches all refund rows and filters by `provider_refund_ref` in JavaScript.
- **Problem:** Every refund webhook scans the whole `order_refund` table (and there is no index on `provider_refund_ref`), so each event costs O(total refunds) in DB/network/memory; a webhook burst during refund batches amplifies this.
- **Fix:** Query directly with `{ provider_refund_ref: event.provider_reference }` (plus provider/order if available) and add an index on `provider_refund_ref`; cap results and update with a status guard.
- **If we skip it:** Webhook latency and DB load grow linearly with historical refunds, risking timeouts and provider retries.

### 10. Admin refund processing picks the newest payment record regardless of status

`packages/medusa/src/api/admin/refunds/[id]/process/route.ts:44-60`

- **What this is:** When no provider is passed, the route selects the latest payment record for the order and calls its provider driver.
- **Problem:** For orders with multiple records (retries, pending placeholders, seeded/manual captures), the newest row can be `pending`, `failed` or `requires_payment`. The refund is then sent against a non-captured reference or silently falls back to the manual driver with only a warning, while the real captured provider payment is never refunded.
- **Fix:** Select only a captured/partially_refunded payment record (prefer the record matching the refund amount/currency, or accept an explicit payment_record_id from finance); return 409 if no captured record exists.
- **If we skip it:** Refunds on retried or multi-record orders silently skip the real provider and reverse local ledgers without returning money.

### 11. Provider `configured` is frozen at import; tests depend on ambient env; metadata can override `order_id`

`packages/medusa/src/lib/payment-providers.ts:125-139, 205-207`; `packages/medusa/src/lib/payment-providers.test.ts:14-30, 45-57`

- **What this is:** `stripeDriver.configured` is computed once when the module loads; tests branch on `process.env.STRIPE_API_KEY` / `RAZORPAY_KEY_ID`; `metadata: { order_id, ...input.metadata }` lets the spread overwrite `order_id`.
- **Problem:** Status can be stale if env changes or modules load before `.env` (tests already assert both possibilities), test outcomes vary by machine/CI secrets instead of being deterministic, and any future caller passing a metadata key can overwrite the canonical `order_id` on the PaymentIntent.
- **Fix:** Make `configured` a getter/function reading env per call; in tests explicitly save/delete/restore env vars around assertions; put `order_id` after the spread.
- **If we skip it:** Admin integration status and checkout gating can disagree with actual configuration, tests become flaky on owner machines, and Stripe metadata can lose the order link.

### 12. Stripe signature verification keeps only the last `v1` and has no timestamp tolerance

`packages/medusa/src/lib/payment-providers.ts:228-246`

- **What this is:** `Object.fromEntries` collapses duplicate `v1` header entries to one and `t` is never compared to current time.
- **Problem:** During Stripe webhook secret rotation the header contains multiple `v1` signatures; only the last is checked, so legitimate events signed with the other active secret fail. Without timestamp tolerance, a captured valid signed request remains accepted indefinitely (mitigated only by event-id dedupe).
- **Fix:** Parse all `v1` values and accept if any matches; reject timestamps more than ~5 minutes from now. Add unit tests for multi-v1 headers and stale timestamps.
- **If we skip it:** Webhook delivery fails during secret rotation, and signature verification does not meet Stripe's replay-protection guidance.

### 13. Notification centre runs sequential N×M queries, is unbounded, and misses mixed-case emails

`packages/medusa/src/lib/notification-centre.ts:47-70`; `packages/medusa/src/lib/business-models.ts:309-330`; DB indexes on `notification_outbox` only cover `id`, `status`, `deleted_at`

- **What this is:** The reader loops `recipient_type × ids` then `recipient_type × emails` issuing separate queries with no `take`/order; emails are lowercased on read while `queueOutbox` stores `recipient_email` as received; no index exists on recipient columns.
- **Problem:** A buyer with two emails and an id issues up to six sequential full-table-scan queries per page load and serializes their entire notification history; a buyer typing `Buyer@Example.com` creates rows with mixed case that the lowercased lookup never matches (dedupe also keys on raw casing).
- **Fix:** Normalize emails to lowercase in `queueOutbox`; query once per `recipient_type` with `$or: [{ recipient_id: { $in: ids } }, { recipient_email: { $in: emails } }]`, add `take`/pagination (or a limit endpoint) and a composite index on `(recipient_type, recipient_id, recipient_email)`.
- **If we skip it:** Notification pages slow down as the outbox grows, and some buyers silently miss notifications.

### 14. New money and routing logic has no automated tests

`packages/medusa/src/lib/payment-providers.test.ts:14-120`; `packages/medusa/src/lib/notification-centre.test.ts:5-43`

- **What this is:** Tests cover pure provider helpers, signature checks, event normalization and row shaping only.
- **Problem:** The risky paths added here — Stripe checkout start/overwrite/resume, outbox dedupe, webhook idempotency and refund status transitions, notification query building — have no route/handler tests, so regressions like findings #2–#7 pass the 100-test suite.
- **Fix:** Add focused tests with stubbed `order_extension`/query objects for: captured-order guard, duplicate webhook delivery, partial refund accumulation, failed-refund handling, and notification centre filtering.
- **If we skip it:** Payment/refund bugs reach production with no failing test to catch or document them.

## Nice to have

### 15. Admin settings page shows hardcoded data as live configuration

`apps/admin/app/(dashboard)/settings/page.tsx:55-68, 72-74, 143-153`; `packages/medusa/src/api/admin/settings/integrations/route.ts:9`; `apps/admin/lib/rbac.ts:28-33`

- **What this is:** Commission percentages and the "Other env-configured services" list (Meilisearch, R2, Sentry shown as "Env config") are static JSX; the page says status is "Live from the backend environment".
- **Problem:** Operators may treat hardcoded commission rates as actual pricing config and assume Meilisearch/R2/Sentry are configured when they are not; also `settings` requires the `admin` area in the UI while the backend endpoint allows `finance`.
- **Fix:** Either remove the static tables for now (or label them "defaults") and report real env booleans from the integrations route; align the allowed roles on both sides.
- **If we skip it:** Misleading ops UI and a harmless but confusing role mismatch.

### 16. Admin notification counts load the whole outbox on every request

`packages/medusa/src/api/admin/notifications/route.ts:16-24`

- **What this is:** After the paginated list query, the route fetches all outbox rows with `listNotificationOutboxes({})` to compute status counts.
- **Problem:** Cost grows with total outbox size on every admin page view (and the hourly dispatcher only increases it).
- **Fix:** Use grouped counts (`status` group by) or a lightweight aggregate query instead of loading all rows.
- **If we skip it:** Notifications admin becomes slower as transactional email volume accumulates.

### 17. Razorpay webhook event IDs do not use the `x-razorpay-event-id` header

`packages/medusa/src/lib/payment-providers.ts:303-320`; `packages/medusa/src/api/webhooks/payments/[provider]/route.ts:29-42`

- **What this is:** For Razorpay, `event_id` is derived from `payload.event` and entity/payment ids; the route never reads the `x-razorpay-event-id` header.
- **Problem:** Distinct events for the same entity, or ignored events sharing the event type string, can collide under the global `event_id` unique index, and the payload does not carry a guaranteed unique delivery id.
- **Fix:** Read `x-razorpay-event-id` in the route, pass it to the normalizer as `event_id`, and keep `(provider, event_id)` unique.
- **If we skip it:** Once Razorpay goes live, redelivery/idempotency behaviour will be inconsistent with Razorpay's documented model.

**Verdict:** Request changes — 7 must-fix findings; the checkout/refund path can strand buyers, misreport unpaid or refunded money, notify vendors for unpaid orders, and create or overwrite payment records. No code was modified during this review.

**Lean:** -35 lines possible (remove the static commission/env lists in `settings/page.tsx`, collapse the notification centre query loops into one query per recipient type, and drop the duplicated placeholder-cleanup blocks once intent creation is atomic).

**Not checked:** Browser/E2E visuals on the new pages, live Razorpay/carrier/Resend delivery (no keys), Cloudflare/CI pipeline, upstream `medusa build` admin-bundler issue, and production data backfill.
