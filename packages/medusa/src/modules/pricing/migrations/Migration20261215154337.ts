import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215154337 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "vendor_pricing_policy" drop constraint if exists "vendor_pricing_policy_vendor_id_unique";`);
    this.addSql(`create table if not exists "pricing_policy" ("key" text not null, "value" jsonb null, "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "pricing_policy_pkey" primary key ("key"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_policy_deleted_at" ON "pricing_policy" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_price_rule" ("id" text not null, "product_id" text not null, "variant_id" text null, "vendor_id" text null, "kind" text check ("kind" in ('wholesale', 'tier')) not null, "buyer_type" text check ("buyer_type" in ('all', 'business')) not null default 'all', "min_qty" integer not null, "max_qty" integer null, "unit_price" numeric not null, "currency_code" text not null default 'inr', "valid_from" timestamptz null, "valid_until" timestamptz null, "status" text check ("status" in ('pending', 'approved', 'rejected')) not null default 'pending', "rejection_reason" text null, "created_by" text null, "updated_by" text null, "reviewed_by" text null, "reviewed_at" timestamptz null, "raw_unit_price" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_price_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_price_rule_deleted_at" ON "product_price_rule" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_pricing_policy" ("id" text not null, "vendor_id" text not null, "max_discount_pct" integer null, "can_offer_tiers" boolean not null default true, "can_offer_rfq" boolean not null default true, "can_negotiate" boolean not null default true, "tier_max_count" integer null, "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_pricing_policy_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_vendor_pricing_policy_vendor_id_unique" ON "vendor_pricing_policy" ("vendor_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_pricing_policy_deleted_at" ON "vendor_pricing_policy" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "pricing_policy" cascade;`);

    this.addSql(`drop table if exists "product_price_rule" cascade;`);

    this.addSql(`drop table if exists "vendor_pricing_policy" cascade;`);
  }

}
