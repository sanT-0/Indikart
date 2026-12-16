import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261216090000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "order_finance" ("id" text not null, "order_id" text not null, "business_model" text check ("business_model" in ('unassigned', 'marketplace', 'merchant_exporter')) null, "currency_code" text not null default 'inr', "display_currency_code" text not null default 'inr', "base_currency" text not null default 'INR', "exchange_rate" double precision not null default 1, "rate_source" text not null default 'manual', "rate_captured_at" timestamptz null, "product_total" numeric not null, "shipping_total" numeric not null default 0, "handling_total" numeric not null default 0, "tax_total" numeric not null default 0, "duty_estimate" numeric not null default 0, "platform_fee" numeric not null default 0, "grand_total" numeric not null, "seller_type" text check ("seller_type" in ('vendor', 'indikartz')) not null default 'vendor', "settlement_responsibility" text check ("settlement_responsibility" in ('vendor', 'indikartz')) not null default 'vendor', "snapshot" jsonb null, "raw_product_total" jsonb not null, "raw_shipping_total" jsonb not null default '{"value":"0","precision":20}', "raw_handling_total" jsonb not null default '{"value":"0","precision":20}', "raw_tax_total" jsonb not null default '{"value":"0","precision":20}', "raw_duty_estimate" jsonb not null default '{"value":"0","precision":20}', "raw_platform_fee" jsonb not null default '{"value":"0","precision":20}', "raw_grand_total" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_finance_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_order_finance_order_id_unique" ON "order_finance" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_finance_deleted_at" ON "order_finance" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "order_line_extension" ("id" text not null, "order_id" text not null, "order_line_item_id" text not null, "product_id" text not null, "variant_id" text null, "vendor_id" text null, "price_rule_id" text null, "unit_code" text not null default 'piece', "unit_label" text null, "requested_qty" integer null, "hs_code" text null, "gst_rate" double precision null, "country_of_origin" text null, "weight_grams" integer null, "packaging_type" text null, "price_snapshot" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_line_extension_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_order_line_extension_order_line_item_id_unique" ON "order_line_extension" ("order_line_item_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_line_extension_order_id" ON "order_line_extension" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_line_extension_deleted_at" ON "order_line_extension" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "order_status_history" ("id" text not null, "order_id" text not null, "scope" text check ("scope" in ('order', 'shipment', 'payment', 'export')) not null default 'order', "status" text not null, "note" text null, "changed_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_status_history_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_status_history_order_id" ON "order_status_history" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_status_history_deleted_at" ON "order_status_history" ("deleted_at") WHERE deleted_at IS NULL;`);

    // Backfill finance snapshots for orders placed before Phase 3.
    // Totals live on order_summary in Medusa v2.
    this.addSql(`insert into "order_finance" ("id", "order_id", "business_model", "currency_code", "display_currency_code", "base_currency", "exchange_rate", "rate_source", "rate_captured_at", "product_total", "shipping_total", "handling_total", "tax_total", "duty_estimate", "platform_fee", "grand_total", "seller_type", "settlement_responsibility", "snapshot", "raw_product_total", "raw_shipping_total", "raw_handling_total", "raw_tax_total", "raw_duty_estimate", "raw_platform_fee", "raw_grand_total")
      select 'ofin_bf_' || o."id", o."id", 'marketplace', lower(o."currency_code"), lower(o."currency_code"), 'INR', 1, 'backfill', coalesce(o."created_at", now()),
        coalesce(t.total, 0), 0, 0, 0, 0, 0, coalesce(t.total, 0), 'vendor', 'vendor',
        jsonb_build_object('backfilled', true),
        jsonb_build_object('value', coalesce(t.total, 0)::text, 'precision', 20),
        jsonb_build_object('value', '0', 'precision', 20),
        jsonb_build_object('value', '0', 'precision', 20),
        jsonb_build_object('value', '0', 'precision', 20),
        jsonb_build_object('value', '0', 'precision', 20),
        jsonb_build_object('value', '0', 'precision', 20),
        jsonb_build_object('value', coalesce(t.total, 0)::text, 'precision', 20)
      from "order" o
      left join lateral (
        select coalesce(
          nullif(nullif(s."totals"->>'current_order_total', '')::numeric, null),
          nullif(nullif(s."totals"->>'original_order_total', '')::numeric, null),
          0
        ) as total
        from "order_summary" s
        where s."order_id" = o."id" and s."deleted_at" is null
        order by s."version" desc
        limit 1
      ) t on true
      where not exists (select 1 from "order_finance" f where f."order_id" = o."id" and f."deleted_at" is null);`);

    // Backfill one history row per existing order.
    this.addSql(`insert into "order_status_history" ("id", "order_id", "scope", "status", "note", "changed_by", "created_at")
      select 'osh_bf_' || o."id", o."id", 'order', o."status"::text, 'Backfilled order status', 'system', coalesce(o."created_at", now())
      from "order" o
      where not exists (select 1 from "order_status_history" h where h."order_id" = o."id" and h."deleted_at" is null);`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "order_status_history" cascade;`);
    this.addSql(`drop table if exists "order_line_extension" cascade;`);
    this.addSql(`drop table if exists "order_finance" cascade;`);
  }

}
