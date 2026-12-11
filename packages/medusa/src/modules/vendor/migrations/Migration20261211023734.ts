import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211023734 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "vendor_rating" drop constraint if exists "vendor_rating_vendor_id_unique";`);
    this.addSql(`alter table if exists "vendor_capability" drop constraint if exists "vendor_capability_vendor_id_unique";`);
    this.addSql(`alter table if exists "vendor" drop constraint if exists "vendor_gstin_unique";`);
    this.addSql(`create table if not exists "vendor" ("id" text not null, "user_id" text not null, "company_name" text not null, "gstin" text not null, "pan" text not null, "iec" text null, "address" jsonb not null, "bank_account" jsonb not null, "kyc_status" text check ("kyc_status" in ('pending', 'verified', 'rejected', 'expired')) not null default 'pending', "commission_rate" integer not null default 0, "payout_schedule" text check ("payout_schedule" in ('weekly', 'biweekly', 'monthly')) not null default 'monthly', "fulfillment_type" text check ("fulfillment_type" in ('own_inventory', 'dropship', 'marketplace')) not null default 'own_inventory', "shipping_origin" jsonb not null, "capabilities" jsonb not null, "ratings" jsonb not null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_vendor_gstin_unique" ON "vendor" ("gstin") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_deleted_at" ON "vendor" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_bank_account" ("id" text not null, "vendor_id" text not null, "account_holder_name" text not null, "account_number" text not null, "ifsc_code" text not null, "bank_name" text not null, "branch_name" text not null, "is_primary" boolean not null default true, "verified_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_bank_account_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_bank_account_deleted_at" ON "vendor_bank_account" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_capability" ("id" text not null, "vendor_id" text not null, "export_ready" boolean not null default false, "domestic_ready" boolean not null default false, "cod_supported" boolean not null default false, "max_order_weight_kg" integer not null default 30, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_capability_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_vendor_capability_vendor_id_unique" ON "vendor_capability" ("vendor_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_capability_deleted_at" ON "vendor_capability" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_kyc" ("id" text not null, "vendor_id" text not null, "document_type" text not null, "document_url" text not null, "verified_at" timestamptz null, "verified_by" text null, "rejection_reason" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_kyc_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_kyc_deleted_at" ON "vendor_kyc" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_rating" ("id" text not null, "vendor_id" text not null, "avg_rating" integer not null default 0, "total_orders" integer not null default 0, "on_time_ship_rate" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_rating_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_vendor_rating_vendor_id_unique" ON "vendor_rating" ("vendor_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_rating_deleted_at" ON "vendor_rating" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "vendor" cascade;`);

    this.addSql(`drop table if exists "vendor_bank_account" cascade;`);

    this.addSql(`drop table if exists "vendor_capability" cascade;`);

    this.addSql(`drop table if exists "vendor_kyc" cascade;`);

    this.addSql(`drop table if exists "vendor_rating" cascade;`);
  }

}
