import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215151003 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "buyer_profile" drop constraint if exists "buyer_profile_customer_id_unique";`);
    this.addSql(`alter table if exists "business_profile" drop constraint if exists "business_profile_customer_id_unique";`);
    this.addSql(`create table if not exists "business_profile" ("id" text not null, "customer_id" text not null, "company_name" text not null, "business_type" text null, "registration_number" text null, "tax_id" text null, "country_code" text null, "website" text null, "contact_name" text null, "contact_phone" text null, "verified" boolean not null default false, "verified_by" text null, "verified_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "business_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_business_profile_customer_id_unique" ON "business_profile" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_business_profile_deleted_at" ON "business_profile" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "buyer_profile" ("id" text not null, "customer_id" text not null, "buyer_type" text check ("buyer_type" in ('individual', 'business')) not null default 'individual', "phone" text null, "preferred_country" text null, "preferred_currency" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "buyer_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_buyer_profile_customer_id_unique" ON "buyer_profile" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_buyer_profile_deleted_at" ON "buyer_profile" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "business_profile" cascade;`);

    this.addSql(`drop table if exists "buyer_profile" cascade;`);
  }

}
