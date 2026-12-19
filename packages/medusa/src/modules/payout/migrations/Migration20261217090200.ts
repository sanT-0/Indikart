import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217090200 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "payout_ledger" add column if not exists "currency_code" text not null default 'inr';`);
    this.addSql(`alter table if exists "payout_ledger" add column if not exists "business_model" text not null default 'marketplace';`);
    this.addSql(`alter table if exists "payout_ledger" add column if not exists "refund_id" text null;`);
    this.addSql(`create index if not exists "IDX_payout_ledger_order_id" on "payout_ledger" ("order_id") where deleted_at is null;`);

    this.addSql(`create table if not exists "settlement_adjustment" ("id" text not null, "vendor_id" text not null, "payout_id" text null, "order_id" text null, "refund_id" text null, "amount" numeric not null, "raw_amount" jsonb not null, "reason" text not null, "created_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "settlement_adjustment_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_settlement_adjustment_vendor_id" ON "settlement_adjustment" ("vendor_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_settlement_adjustment_order_id" ON "settlement_adjustment" ("order_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "settlement_adjustment" cascade;`);
    this.addSql(`alter table if exists "payout_ledger" drop column if exists "refund_id";`);
    this.addSql(`alter table if exists "payout_ledger" drop column if exists "business_model";`);
    this.addSql(`alter table if exists "payout_ledger" drop column if exists "currency_code";`);
  }

}
