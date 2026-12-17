import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217120000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "export_operation" ("id" text not null, "order_id" text not null, "status" text check ("status" in ('awaiting', 'docs_approved', 'dispatched', 'delivered')) not null default 'awaiting', "checklist" jsonb null, "shipping_instructions" text null, "customs_status" text check ("customs_status" in ('pending', 'cleared', 'held')) not null default 'pending', "approved_by" text null, "approved_at" timestamptz null, "dispatched_at" timestamptz null, "delivered_at" timestamptz null, "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "export_operation_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_export_operation_order_id_unique" ON "export_operation" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_export_operation_status" ON "export_operation" ("status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "shipment_exception" ("id" text not null, "order_id" text not null, "shipment_id" text null, "kind" text check ("kind" in ('delayed', 'damaged', 'lost', 'customs_hold')) not null, "status" text check ("status" in ('open', 'resolved')) not null default 'open', "note" text not null, "resolution" text null, "reported_by" text null, "resolved_by" text null, "resolved_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "shipment_exception_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shipment_exception_order_id" ON "shipment_exception" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shipment_exception_shipment_id" ON "shipment_exception" ("shipment_id") WHERE deleted_at IS NULL AND shipment_id IS NOT NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "shipment_exception" cascade;`);
    this.addSql(`drop table if exists "export_operation" cascade;`);
  }

}
