import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211052735 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "vendor_application" drop constraint if exists "vendor_application_email_unique";`);
    this.addSql(`alter table if exists "vendor_application" drop constraint if exists "vendor_application_user_id_unique";`);
    this.addSql(`create table if not exists "vendor_application" ("id" text not null, "user_id" text not null, "email" text not null, "phone" text null, "email_verified" boolean not null default false, "phone_verified" boolean not null default false, "entity_type" text null, "legal_name" text null, "trade_name" text null, "pan" text null, "gstin" text null, "iec" text null, "address" jsonb null, "business_category" jsonb null, "status" text check ("status" in ('started', 'business_details', 'kyc_upload', 'compliance_check', 'payout_setup', 'completed', 'rejected')) not null default 'started', "rejection_reason" text null, "gsp_response" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_application_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_vendor_application_user_id_unique" ON "vendor_application" ("user_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_vendor_application_email_unique" ON "vendor_application" ("email") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_application_deleted_at" ON "vendor_application" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_kyc_document" ("id" text not null, "application_id" text not null, "document_type" text not null, "file_url" text not null, "file_name" text not null, "file_size" integer not null, "mime_type" text not null, "ocr_data" jsonb null, "status" text not null default 'uploaded', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_kyc_document_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_kyc_document_deleted_at" ON "vendor_kyc_document" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "vendor_application" cascade;`);

    this.addSql(`drop table if exists "vendor_kyc_document" cascade;`);
  }

}
