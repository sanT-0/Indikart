import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215154324 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "product_extension" drop constraint if exists "product_extension_product_id_unique";`);
    this.addSql(`alter table if exists "category" drop constraint if exists "category_slug_unique";`);
    this.addSql(`create table if not exists "category" ("id" text not null, "parent_id" text null, "name" text not null, "slug" text not null, "description" text null, "image_url" text null, "sort_order" integer not null default 0, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "category_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_category_slug_unique" ON "category" ("slug") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_category_deleted_at" ON "category" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_category_link" ("id" text not null, "product_id" text not null, "category_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_category_link_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_category_link_deleted_at" ON "product_category_link" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_country_availability" ("id" text not null, "product_id" text not null, "country_code" text not null, "is_available" boolean not null default true, "restriction_reason" text null, "lead_days" integer null, "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_country_availability_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_country_availability_deleted_at" ON "product_country_availability" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_document" ("id" text not null, "product_id" text not null, "vendor_id" text null, "kind" text not null default 'other', "file_key" text not null, "file_name" text not null, "mime_type" text not null, "size_bytes" integer not null default 0, "is_private" boolean not null default true, "uploaded_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_document_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_document_deleted_at" ON "product_document" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_extension" ("id" text not null, "product_id" text not null, "unit_code" text not null default 'piece', "moq" integer not null default 1, "max_qty_per_order" integer null, "weight_grams" integer null, "length_mm" integer null, "width_mm" integer null, "height_mm" integer null, "packaging_type" text null, "packaging_notes" text null, "rfq_only" boolean not null default false, "rfq_required_above" integer null, "negotiated_pricing_allowed" boolean not null default true, "shelf_life_days" integer null, "storage_instructions" text null, "is_exportable" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_extension_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_extension_product_id_unique" ON "product_extension" ("product_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_extension_deleted_at" ON "product_extension" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "category" cascade;`);

    this.addSql(`drop table if exists "product_category_link" cascade;`);

    this.addSql(`drop table if exists "product_country_availability" cascade;`);

    this.addSql(`drop table if exists "product_document" cascade;`);

    this.addSql(`drop table if exists "product_extension" cascade;`);
  }

}
