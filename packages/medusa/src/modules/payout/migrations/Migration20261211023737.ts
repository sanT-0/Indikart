import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211023737 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "payout_ledger" ("id" text not null, "vendor_id" text not null, "order_id" text not null, "line_item_id" text not null, "sale_amount" numeric not null, "commission_amount" numeric not null, "tds_amount" numeric not null default 0, "shipping_deduction" numeric not null default 0, "gateway_fee_deduction" numeric not null default 0, "net_amount" numeric not null, "payout_id" text not null, "status" text not null default 'pending', "raw_sale_amount" jsonb not null, "raw_commission_amount" jsonb not null, "raw_tds_amount" jsonb not null default '{"value":"0","precision":20}', "raw_shipping_deduction" jsonb not null default '{"value":"0","precision":20}', "raw_gateway_fee_deduction" jsonb not null default '{"value":"0","precision":20}', "raw_net_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "payout_ledger_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_payout_ledger_deleted_at" ON "payout_ledger" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "reconciliation" ("id" text not null, "vendor_id" text not null, "period_start" timestamptz not null, "period_end" timestamptz not null, "expected_amount" numeric not null, "actual_amount" numeric not null, "discrepancy" numeric not null default 0, "status" text check ("status" in ('pending', 'matched', 'discrepancy', 'resolved')) not null default 'pending', "discrepancies" jsonb null, "resolved_at" timestamptz null, "resolved_by" text null, "raw_expected_amount" jsonb not null, "raw_actual_amount" jsonb not null, "raw_discrepancy" jsonb not null default '{"value":"0","precision":20}', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "reconciliation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_reconciliation_deleted_at" ON "reconciliation" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tds_record" ("id" text not null, "vendor_id" text not null, "payout_id" text not null, "financial_year" text not null, "quarter" integer not null, "gross_amount" numeric not null, "tds_rate" integer not null default 10, "tds_amount" numeric not null, "challan_number" text null, "challan_date" timestamptz null, "certificate_number" text null, "certificate_date" timestamptz null, "deposited" boolean not null default false, "deposited_at" timestamptz null, "raw_gross_amount" jsonb not null, "raw_tds_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tds_record_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tds_record_deleted_at" ON "tds_record" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_payout" ("id" text not null, "vendor_id" text not null, "gross_amount" numeric not null, "commission_amount" numeric not null default 0, "tds_amount" numeric not null default 0, "shipping_deduction" numeric not null default 0, "gateway_fee_deduction" numeric not null default 0, "net_amount" numeric not null, "period_start" timestamptz not null, "period_end" timestamptz not null, "status" text check ("status" in ('pending', 'processing', 'completed', 'failed', 'cancelled')) not null default 'pending', "razorpayx_payout_id" text null, "razorpayx_fund_account_id" text null, "failure_reason" text null, "processed_at" timestamptz null, "completed_at" timestamptz null, "raw_gross_amount" jsonb not null, "raw_commission_amount" jsonb not null default '{"value":"0","precision":20}', "raw_tds_amount" jsonb not null default '{"value":"0","precision":20}', "raw_shipping_deduction" jsonb not null default '{"value":"0","precision":20}', "raw_gateway_fee_deduction" jsonb not null default '{"value":"0","precision":20}', "raw_net_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_payout_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_payout_deleted_at" ON "vendor_payout" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "payout_ledger" cascade;`);

    this.addSql(`drop table if exists "reconciliation" cascade;`);

    this.addSql(`drop table if exists "tds_record" cascade;`);

    this.addSql(`drop table if exists "vendor_payout" cascade;`);
  }

}
