import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261212090000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "vendor_shipment" ("id" text not null, "order_id" text not null, "vendor_id" text not null, "carrier" text not null, "tracking_number" text not null, "tracking_url" text null, "status" text check ("status" in ('packed', 'shipped', 'delivered', 'returned')) not null default 'shipped', "shipped_at" timestamptz null, "delivered_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_shipment_pkey" primary key ("id"));`);
    this.addSql(`create index if not exists "IDX_vendor_shipment_order_id" on "vendor_shipment" ("order_id") where deleted_at is null;`);
    this.addSql(`create index if not exists "IDX_vendor_shipment_vendor_id" on "vendor_shipment" ("vendor_id") where deleted_at is null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "vendor_shipment" cascade;`);
  }

}
