import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211023738 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "product_export_compliance" drop constraint if exists "product_export_compliance_product_id_unique";`);
    this.addSql(`alter table if exists "product_domestic_compliance" drop constraint if exists "product_domestic_compliance_product_id_unique";`);
    this.addSql(`create table if not exists "product_domestic_compliance" ("id" text not null, "product_id" text not null, "is_domestic" boolean not null default true, "hsn_code" text not null, "gst_rate" integer not null, "is_exempt" boolean not null default false, "exemption_notification" text null, "fssai_license" text null, "ayush_license" text null, "domestic_price_adjustment" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_domestic_compliance_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_domestic_compliance_product_id_unique" ON "product_domestic_compliance" ("product_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_domestic_compliance_deleted_at" ON "product_domestic_compliance" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_export_compliance" ("id" text not null, "product_id" text not null, "is_exportable" boolean not null default true, "hs_code" text not null, "origin_country" text not null default 'IN', "manufacturer" text null, "certifications" jsonb null, "requires_license" boolean not null default false, "license_type" text null, "license_number" text null, "license_expiry" timestamptz null, "restricted_countries" jsonb null, "restricted_ports" jsonb null, "export_price_adjustment" integer not null default 0, "export_brand_name" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_export_compliance_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_export_compliance_product_id_unique" ON "product_export_compliance" ("product_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_export_compliance_deleted_at" ON "product_export_compliance" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "product_domestic_compliance" cascade;`);

    this.addSql(`drop table if exists "product_export_compliance" cascade;`);
  }

}
