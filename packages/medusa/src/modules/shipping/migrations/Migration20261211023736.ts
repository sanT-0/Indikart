import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211023736 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "shipment" ("id" text not null, "order_id" text not null, "vendor_id" text null, "shipping_method_id" text not null, "shipping_address" jsonb not null, "pickup_address" jsonb null, "tracking_number" text null, "tracking_url" text null, "status" text check ("status" in ('pending', 'pickup_scheduled', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed', 'returned', 'cancelled')) not null default 'pending', "weight_kg" integer not null, "dimensions" jsonb null, "provider_shipment_id" text null, "pickup_scheduled_at" timestamptz null, "picked_up_at" timestamptz null, "delivered_at" timestamptz null, "label_url" text null, "manifest_url" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "shipment_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shipment_deleted_at" ON "shipment" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "shipping_rate" ("id" text not null, "method_id" text not null, "min_weight_kg" integer not null, "max_weight_kg" integer null, "base_rate" numeric not null, "additional_per_kg" numeric not null default 0, "cod_charge" numeric not null default 0, "fuel_surcharge_pct" numeric not null default 0, "gst_rate" numeric not null default 18, "currency_code" text not null default 'INR', "raw_base_rate" jsonb not null, "raw_additional_per_kg" jsonb not null default '{"value":"0","precision":20}', "raw_cod_charge" jsonb not null default '{"value":"0","precision":20}', "raw_fuel_surcharge_pct" jsonb not null default '{"value":"0","precision":20}', "raw_gst_rate" jsonb not null default '{"value":"18","precision":20}', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "shipping_rate_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shipping_rate_deleted_at" ON "shipping_rate" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "shipping_zone" ("id" text not null, "profile_id" text not null, "name" text not null, "countries" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "shipping_zone_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shipping_zone_deleted_at" ON "shipping_zone" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tracking_event" ("id" text not null, "shipment_id" text not null, "status" text not null, "description" text null, "location" text null, "event_time" timestamptz not null, "provider_event_code" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tracking_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tracking_event_deleted_at" ON "tracking_event" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_shipping_method" ("id" text not null, "zone_id" text not null, "name" text not null, "provider" text check ("provider" in ('shiprocket', 'clickpost', 'dhl', 'fedex', 'indiapost', 'self')) not null, "service_level" text check ("service_level" in ('express', 'standard', 'economy')) not null, "estimated_days_min" integer not null, "estimated_days_max" integer not null, "provider_service_code" text null, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_shipping_method_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_shipping_method_deleted_at" ON "vendor_shipping_method" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "vendor_shipping_profile" ("id" text not null, "name" text not null, "type" text check ("type" in ('shiprocket', 'clickpost', 'dhl', 'fedex', 'indiapost', 'self')) not null default 'self', "vendor_id" text null, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "vendor_shipping_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_vendor_shipping_profile_deleted_at" ON "vendor_shipping_profile" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "shipment" cascade;`);

    this.addSql(`drop table if exists "shipping_rate" cascade;`);

    this.addSql(`drop table if exists "shipping_zone" cascade;`);

    this.addSql(`drop table if exists "tracking_event" cascade;`);

    this.addSql(`drop table if exists "vendor_shipping_method" cascade;`);

    this.addSql(`drop table if exists "vendor_shipping_profile" cascade;`);
  }

}
