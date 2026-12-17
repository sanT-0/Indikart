import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217090300 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "vendor_order_acceptance" ("id" text not null, "order_id" text not null, "vendor_id" text not null, "status" text check ("status" in ('pending', 'accepted', 'rejected')) not null default 'pending', "accepted_at" timestamptz null, "rejected_reason" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_order_acceptance_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_order_acceptance_order_id" ON "vendor_order_acceptance" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_order_acceptance_vendor_id" ON "vendor_order_acceptance" ("vendor_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "vendor_order_acceptance" cascade;`);
  }

}
