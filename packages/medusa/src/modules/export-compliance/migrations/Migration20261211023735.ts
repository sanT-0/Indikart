import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211023735 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "shipping_bill" drop constraint if exists "shipping_bill_order_id_unique";`);
    this.addSql(`alter table if exists "packing_list" drop constraint if exists "packing_list_order_id_unique";`);
    this.addSql(`alter table if exists "hs_code" drop constraint if exists "hs_code_code_unique";`);
    this.addSql(`alter table if exists "export_license" drop constraint if exists "export_license_license_number_unique";`);
    this.addSql(`alter table if exists "commercial_invoice" drop constraint if exists "commercial_invoice_order_id_unique";`);
    this.addSql(`alter table if exists "certificate_of_origin" drop constraint if exists "certificate_of_origin_order_id_unique";`);
    this.addSql(`create table if not exists "brc_firc" ("id" text not null, "order_id" text not null, "vendor_id" text not null, "type" text check ("type" in ('BRC', 'FIRC')) not null, "reference_number" text not null, "issue_date" timestamptz not null, "bank_name" text not null, "amount_inr" numeric not null, "amount_foreign" numeric not null, "foreign_currency" text not null, "exchange_rate" integer not null, "pdf_url" text null, "is_submitted_to_bank" boolean not null default false, "raw_amount_inr" jsonb not null, "raw_amount_foreign" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "brc_firc_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_brc_firc_deleted_at" ON "brc_firc" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "certificate_of_origin" ("id" text not null, "order_id" text not null, "coo_number" text not null, "issue_date" timestamptz not null, "expiry_date" timestamptz not null, "issuing_authority" text not null, "preferential_treatment" text not null, "pdf_url" text null, "is_submitted" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "certificate_of_origin_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_certificate_of_origin_order_id_unique" ON "certificate_of_origin" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_certificate_of_origin_deleted_at" ON "certificate_of_origin" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "commercial_invoice" ("id" text not null, "order_id" text not null, "invoice_number" text not null, "invoice_date" timestamptz not null, "seller_name" text not null, "seller_address" text not null, "seller_gstin" text not null, "seller_iec" text not null, "buyer_name" text not null, "buyer_address" text not null, "buyer_country" text not null, "buyer_tax_id" text null, "items" jsonb not null, "total_value" numeric not null, "currency_code" text not null, "exchange_rate" integer not null, "incoterms" text null, "port_of_loading" text null, "port_of_discharge" text null, "vessel_flight" text null, "pdf_url" text null, "is_submitted" boolean not null default false, "raw_total_value" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "commercial_invoice_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_commercial_invoice_order_id_unique" ON "commercial_invoice" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_commercial_invoice_deleted_at" ON "commercial_invoice" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "export_license" ("id" text not null, "vendor_id" text not null, "license_type" text not null, "license_number" text not null, "issued_by" text not null, "issue_date" timestamptz not null, "expiry_date" timestamptz not null, "covered_hs_codes" jsonb null, "covered_countries" jsonb null, "pdf_url" text null, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "export_license_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_export_license_license_number_unique" ON "export_license" ("license_number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_export_license_deleted_at" ON "export_license" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "hs_code" ("id" text not null, "code" text not null, "description" text not null, "parent_code" text null, "level" integer not null default 0, "is_active" boolean not null default true, "gst_rate" integer null, "export_policy" text null, "import_policy" text null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "hs_code_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_hs_code_code_unique" ON "hs_code" ("code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_hs_code_deleted_at" ON "hs_code" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "packing_list" ("id" text not null, "order_id" text not null, "list_number" text not null, "list_date" timestamptz not null, "packages" jsonb not null, "total_weight_kg" numeric not null, "total_volume_cbm" numeric not null, "pdf_url" text null, "raw_total_weight_kg" jsonb not null, "raw_total_volume_cbm" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "packing_list_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_packing_list_order_id_unique" ON "packing_list" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_packing_list_deleted_at" ON "packing_list" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "shipping_bill" ("id" text not null, "order_id" text not null, "sb_number" text not null, "sb_date" timestamptz not null, "iec_number" text not null, "ad_code" text not null, "port_code" text not null, "status" text check ("status" in ('draft', 'submitted', 'assessed', 'paid', 'let_export_order', 'exported')) not null default 'draft', "items" jsonb not null, "total_fob_value" numeric not null, "duty_amount" numeric not null default 0, "assessed_at" timestamptz null, "let_export_order_date" timestamptz null, "exported_at" timestamptz null, "pdf_url" text null, "acknowledgment_number" text null, "raw_total_fob_value" jsonb not null, "raw_duty_amount" jsonb not null default '{"value":"0","precision":20}', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "shipping_bill_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_shipping_bill_order_id_unique" ON "shipping_bill" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shipping_bill_deleted_at" ON "shipping_bill" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "brc_firc" cascade;`);

    this.addSql(`drop table if exists "certificate_of_origin" cascade;`);

    this.addSql(`drop table if exists "commercial_invoice" cascade;`);

    this.addSql(`drop table if exists "export_license" cascade;`);

    this.addSql(`drop table if exists "hs_code" cascade;`);

    this.addSql(`drop table if exists "packing_list" cascade;`);

    this.addSql(`drop table if exists "shipping_bill" cascade;`);
  }

}
