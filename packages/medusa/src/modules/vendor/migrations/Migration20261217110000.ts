import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217110000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "vendor_shipment" add column if not exists "responsibility" text not null default 'vendor_managed' check ("responsibility" in ('vendor_managed', 'indikartz_managed', 'combined'));`);
    this.addSql(`create table if not exists "vendor_shipment_event" ("id" text not null, "shipment_id" text not null, "status" text check ("status" in ('packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'exception', 'returned')) not null default 'shipped', "location" text null, "note" text null, "source" text check ("source" in ('manual', 'provider_webhook')) not null default 'manual', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_shipment_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_shipment_event_shipment_id" ON "vendor_shipment_event" ("shipment_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "vendor_shipment_event" cascade;`);
    this.addSql(`alter table "vendor_shipment" drop column if exists "responsibility";`);
  }

}
