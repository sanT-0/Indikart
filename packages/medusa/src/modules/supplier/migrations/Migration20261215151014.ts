import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215151014 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "supplier_account" drop constraint if exists "supplier_account_auth_identity_id_unique";`);
    this.addSql(`alter table if exists "supplier" drop constraint if exists "supplier_email_unique";`);
    this.addSql(`create table if not exists "supplier" ("id" text not null, "company_name" text not null, "contact_name" text null, "email" text not null, "phone" text null, "pan" text null, "gstin" text null, "address" text null, "city" text null, "state" text null, "country_code" text not null default 'IN', "postal_code" text null, "status" text check ("status" in ('pending', 'active', 'inactive')) not null default 'pending', "verified_at" timestamptz null, "verified_by" text null, "linked_vendor_id" text null, "created_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_supplier_email_unique" ON "supplier" ("email") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_deleted_at" ON "supplier" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "supplier_account" ("id" text not null, "supplier_id" text not null, "auth_identity_id" text not null, "email" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_account_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_supplier_account_auth_identity_id_unique" ON "supplier_account" ("auth_identity_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_account_deleted_at" ON "supplier_account" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "supplier" cascade;`);

    this.addSql(`drop table if exists "supplier_account" cascade;`);
  }

}
