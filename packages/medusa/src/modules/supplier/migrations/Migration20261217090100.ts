import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217090100 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "supplier_purchase_order" ("id" text not null, "number" text not null, "order_id" text not null, "supplier_id" text not null, "status" text check ("status" in ('draft', 'sent', 'confirmed', 'rejected', 'ready', 'dispatched', 'received', 'cancelled')) not null default 'draft', "currency_code" text not null default 'inr', "subtotal" numeric not null, "shipping_cost" numeric not null default 0, "tax_total" numeric not null default 0, "total" numeric not null, "expected_delivery_date" timestamptz null, "payment_terms" text null, "notes" text null, "confirmed_at" timestamptz null, "dispatched_at" timestamptz null, "created_by" text null, "metadata" jsonb null, "raw_subtotal" jsonb not null, "raw_shipping_cost" jsonb not null default '{"value":"0","precision":20}', "raw_tax_total" jsonb not null default '{"value":"0","precision":20}', "raw_total" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_purchase_order_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_supplier_purchase_order_number_unique" ON "supplier_purchase_order" ("number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_purchase_order_order_id" ON "supplier_purchase_order" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_purchase_order_supplier_id" ON "supplier_purchase_order" ("supplier_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "supplier_purchase_item" ("id" text not null, "purchase_order_id" text not null, "product_id" text null, "variant_id" text null, "description" text not null, "quantity" double precision not null, "unit_code" text not null default 'piece', "unit_cost" numeric not null, "line_total" numeric not null, "received_qty" double precision not null default 0, "raw_unit_cost" jsonb not null, "raw_line_total" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_purchase_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_purchase_item_purchase_order_id" ON "supplier_purchase_item" ("purchase_order_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "supplier_po_document" ("id" text not null, "purchase_order_id" text not null, "kind" text check ("kind" in ('quote', 'invoice', 'packing_list', 'qc_report', 'other')) not null default 'other', "file_key" text null, "original_name" text not null, "mime_type" text not null default 'application/octet-stream', "size_bytes" integer not null default 0, "uploaded_by" text null, "content_base64" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "supplier_po_document_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_supplier_po_document_purchase_order_id" ON "supplier_po_document" ("purchase_order_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "goods_receipt" ("id" text not null, "purchase_order_id" text not null, "received_at" timestamptz not null, "received_by" text null, "quality_status" text check ("quality_status" in ('pending', 'passed', 'partial', 'failed')) not null default 'pending', "notes" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "goods_receipt_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_goods_receipt_purchase_order_id" ON "goods_receipt" ("purchase_order_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "goods_receipt" cascade;`);
    this.addSql(`drop table if exists "supplier_po_document" cascade;`);
    this.addSql(`drop table if exists "supplier_purchase_item" cascade;`);
    this.addSql(`drop table if exists "supplier_purchase_order" cascade;`);
  }

}
