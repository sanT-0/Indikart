import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217090000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "order_business_model" ("id" text not null, "order_id" text not null, "model" text check ("model" in ('marketplace', 'merchant_exporter')) not null default 'marketplace', "status" text check ("status" in ('assigned', 'locked')) not null default 'assigned', "assigned_by" text null, "assigned_at" timestamptz null, "locked_by" text null, "locked_at" timestamptz null, "change_reason" text null, "previous_model" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_business_model_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_order_business_model_order_id_unique" ON "order_business_model" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_business_model_deleted_at" ON "order_business_model" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "order_model_history" ("id" text not null, "order_id" text not null, "from_model" text null, "to_model" text not null, "reason" text not null default '', "changed_by" text not null, "changed_email" text null, "changed_at" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_model_history_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_model_history_order_id" ON "order_model_history" ("order_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "order_expense" ("id" text not null, "order_id" text not null, "purchase_order_id" text null, "kind" text check ("kind" in ('supplier_cost', 'freight', 'handling', 'platform_fee', 'tax', 'duty', 'other')) not null, "amount" numeric not null, "raw_amount" jsonb not null, "currency_code" text not null default 'inr', "description" text null, "incurred_at" timestamptz null, "created_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_expense_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_expense_order_id" ON "order_expense" ("order_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "merchant_order_finance" ("id" text not null, "order_id" text not null, "currency_code" text not null default 'inr', "revenue" numeric not null, "supplier_cost" numeric not null default 0, "shipping_expense" numeric not null default 0, "handling_expense" numeric not null default 0, "other_expenses" numeric not null default 0, "refunds" numeric not null default 0, "adjustments" numeric not null default 0, "gross_margin" numeric not null, "margin_pct" double precision not null default 0, "computed_at" timestamptz null, "snapshot" jsonb null, "raw_revenue" jsonb not null, "raw_supplier_cost" jsonb not null default '{"value":"0","precision":20}', "raw_shipping_expense" jsonb not null default '{"value":"0","precision":20}', "raw_handling_expense" jsonb not null default '{"value":"0","precision":20}', "raw_other_expenses" jsonb not null default '{"value":"0","precision":20}', "raw_refunds" jsonb not null default '{"value":"0","precision":20}', "raw_adjustments" jsonb not null default '{"value":"0","precision":20}', "raw_gross_margin" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "merchant_order_finance_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_merchant_order_finance_order_id_unique" ON "merchant_order_finance" ("order_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "order_refund" ("id" text not null, "order_id" text not null, "business_model" text not null, "amount" numeric not null, "raw_amount" jsonb not null, "currency_code" text not null default 'inr', "reason" text not null, "kind" text check ("kind" in ('full', 'partial')) not null default 'partial', "status" text check ("status" in ('requested', 'approved', 'rejected', 'processing', 'processed', 'failed')) not null default 'requested', "requested_by_type" text check ("requested_by_type" in ('customer', 'vendor', 'user')) not null default 'user', "requested_by_id" text null, "approved_by" text null, "approved_at" timestamptz null, "provider" text null, "provider_refund_ref" text null, "processed_at" timestamptz null, "restock" boolean not null default false, "notes" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_refund_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_refund_order_id" ON "order_refund" ("order_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "order_refund_item" ("id" text not null, "refund_id" text not null, "order_line_item_id" text not null, "quantity" double precision not null, "amount" numeric not null, "raw_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_refund_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_refund_item_refund_id" ON "order_refund_item" ("refund_id") WHERE deleted_at IS NULL;`);

    // Backfill a model assignment row for orders placed before Phase 5.
    this.addSql(`insert into "order_business_model" ("id", "order_id", "model", "status", "assigned_by", "assigned_at", "created_at", "updated_at")
      select 'obm_bf_' || o."id", o."id",
        case when f."business_model" = 'merchant_exporter' then 'merchant_exporter' else 'marketplace' end,
        'assigned', 'system', coalesce(o."created_at", now()), now(), now()
      from "order" o
      left join "order_finance" f on f."order_id" = o."id" and f."deleted_at" is null
      where not exists (select 1 from "order_business_model" m where m."order_id" = o."id" and m."deleted_at" is null);`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "order_refund_item" cascade;`);
    this.addSql(`drop table if exists "order_refund" cascade;`);
    this.addSql(`drop table if exists "merchant_order_finance" cascade;`);
    this.addSql(`drop table if exists "order_expense" cascade;`);
    this.addSql(`drop table if exists "order_model_history" cascade;`);
    this.addSql(`drop table if exists "order_business_model" cascade;`);
  }

}
