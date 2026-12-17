import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217100000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "vendor_shipment_item" ("id" text not null, "shipment_id" text not null, "order_line_item_id" text not null, "quantity" double precision not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_shipment_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_shipment_item_shipment_id" ON "vendor_shipment_item" ("shipment_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_shipment_item_order_line_item_id" ON "vendor_shipment_item" ("order_line_item_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "vendor_shipment_item" cascade;`);
  }

}
