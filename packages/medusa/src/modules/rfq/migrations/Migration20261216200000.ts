import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261216200000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "rfq" ("id" text not null, "number" text not null, "customer_id" text null, "contact_email" text not null, "contact_name" text null, "company_name" text null, "contact_phone" text null, "buyer_type" text not null default 'individual', "destination_country" text not null, "destination_postal_code" text null, "destination_city" text null, "shipping_address" jsonb null, "incoterms" text null, "target_currency" text not null default 'INR', "fx_rate_to_inr" double precision not null default 1, "status" text check ("status" in ('submitted', 'in_review', 'quoted', 'negotiating', 'accepted', 'rejected', 'expired', 'converted', 'cancelled')) not null default 'submitted', "source" text not null default 'storefront', "path_reason" text null, "assigned_vendor_id" text null, "assigned_user_id" text null, "notes" text null, "converted_order_id" text null, "converted_at" timestamptz null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "rfq_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_rfq_number_unique" ON "rfq" ("number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_customer_id" ON "rfq" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_status" ON "rfq" ("status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_deleted_at" ON "rfq" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "rfq_item" ("id" text not null, "rfq_id" text not null, "product_id" text not null, "variant_id" text null, "vendor_id" text null, "title" text not null, "handle" text null, "quantity" integer not null, "unit_code" text not null default 'piece', "retail_price" double precision not null default 0, "line_reason" text null, "notes" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "rfq_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_item_rfq_id" ON "rfq_item" ("rfq_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_item_vendor_id" ON "rfq_item" ("vendor_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_item_deleted_at" ON "rfq_item" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "rfq_attachment" ("id" text not null, "rfq_id" text not null, "uploaded_by_type" text not null default 'customer', "uploaded_by_id" text null, "file_name" text not null, "mime_type" text not null default 'application/octet-stream', "byte_size" integer not null default 0, "content_base64" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "rfq_attachment_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_attachment_rfq_id" ON "rfq_attachment" ("rfq_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_rfq_attachment_deleted_at" ON "rfq_attachment" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "quotation" ("id" text not null, "rfq_id" text not null, "vendor_id" text null, "version" integer not null default 1, "status" text check ("status" in ('submitted', 'accepted', 'rejected', 'superseded', 'expired', 'withdrawn')) not null default 'submitted', "created_by_type" text not null default 'vendor', "created_by_id" text null, "created_by_email" text null, "currency_code" text not null default 'inr', "display_currency" text not null default 'INR', "fx_rate_to_inr" double precision not null default 1, "subtotal_inr" double precision not null default 0, "shipping_inr" double precision not null default 0, "handling_inr" double precision not null default 0, "duty_inr" double precision not null default 0, "tax_inr" double precision not null default 0, "total_inr" double precision not null default 0, "incoterms" text null, "delivery_min_days" integer null, "delivery_max_days" integer null, "delivery_text" text null, "valid_until" timestamptz not null, "notes" text null, "terms" text null, "accepted_at" timestamptz null, "rejected_at" timestamptz null, "rejection_reason" text null, "converted_order_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "quotation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_rfq_id" ON "quotation" ("rfq_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_status" ON "quotation" ("status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_deleted_at" ON "quotation" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "quotation_item" ("id" text not null, "quotation_id" text not null, "rfq_id" text not null, "rfq_item_id" text null, "product_id" text null, "variant_id" text null, "title" text not null, "quantity" integer not null, "unit_price" double precision not null, "line_total" double precision not null, "lead_time_days" integer null, "notes" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "quotation_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_item_quotation_id" ON "quotation_item" ("quotation_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_item_deleted_at" ON "quotation_item" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "quotation_event" ("id" text not null, "rfq_id" text not null, "quotation_id" text null, "event" text not null, "actor_type" text not null default 'system', "actor_id" text null, "actor_email" text null, "note" text null, "data" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "quotation_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_event_rfq_id" ON "quotation_event" ("rfq_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quotation_event_deleted_at" ON "quotation_event" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "notification_outbox" ("id" text not null, "channel" text not null default 'email', "template" text not null, "recipient_type" text not null, "recipient_id" text null, "recipient_email" text not null, "subject" text not null, "payload" jsonb null, "status" text check ("status" in ('queued', 'sent', 'failed', 'skipped')) not null default 'queued', "entity_type" text null, "entity_id" text null, "sent_at" timestamptz null, "error" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "notification_outbox_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_notification_outbox_status" ON "notification_outbox" ("status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_notification_outbox_deleted_at" ON "notification_outbox" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "notification_outbox" cascade;`);
    this.addSql(`drop table if exists "quotation_event" cascade;`);
    this.addSql(`drop table if exists "quotation_item" cascade;`);
    this.addSql(`drop table if exists "quotation" cascade;`);
    this.addSql(`drop table if exists "rfq_attachment" cascade;`);
    this.addSql(`drop table if exists "rfq_item" cascade;`);
    this.addSql(`drop table if exists "rfq" cascade;`);
  }
}
