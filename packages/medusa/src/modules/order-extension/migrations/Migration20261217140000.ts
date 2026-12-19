import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217140000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "payment_record" ("id" text not null, "order_id" text not null, "provider" text not null, "provider_reference" text null, "amount" bigint not null, "currency_code" text not null default 'inr', "status" text check ("status" in ('requires_payment', 'pending', 'captured', 'failed', 'refunded', 'partially_refunded')) not null default 'requires_payment', "client_secret" text null, "failure_reason" text null, "raw_payload" jsonb null, "captured_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "payment_record_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_payment_record_order_id" ON "payment_record" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_payment_record_provider_reference" ON "payment_record" ("provider", "provider_reference") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "payment_webhook_event" ("id" text not null, "provider" text not null, "event_id" text not null, "type" text not null, "payload" jsonb null, "payment_record_id" text null, "status" text check ("status" in ('processed', 'duplicate', 'ignored', 'failed')) not null default 'processed', "error" text null, "processed_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "payment_webhook_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_payment_webhook_event_event_id_unique" ON "payment_webhook_event" ("event_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_payment_webhook_event_provider" ON "payment_webhook_event" ("provider") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "payment_webhook_event" cascade;`);
    this.addSql(`drop table if exists "payment_record" cascade;`);
  }

}
