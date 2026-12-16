import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215154310 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "taxonomy_country" ("code" text not null, "name" text not null, "currency_code" text not null, "dial_code" text null, "is_active" boolean not null default true, "is_export_destination" boolean not null default true, "postcode_regex" text null, "default_shipping_min_days" integer null, "default_shipping_max_days" integer null, "duty_display_text" text null, "sort_order" integer not null default 0, "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "taxonomy_country_pkey" primary key ("code"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_taxonomy_country_deleted_at" ON "taxonomy_country" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "taxonomy_currency" ("code" text not null, "name" text not null, "symbol" text not null, "rate_to_inr" numeric not null default 1, "rate_source" text not null default 'manual', "rate_updated_at" timestamptz null, "is_active" boolean not null default true, "raw_rate_to_inr" jsonb not null default '{"value":"1","precision":20}', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "taxonomy_currency_pkey" primary key ("code"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_taxonomy_currency_deleted_at" ON "taxonomy_currency" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "unit_of_measure" ("code" text not null, "name" text not null, "symbol" text null, "is_active" boolean not null default true, "sort_order" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "unit_of_measure_pkey" primary key ("code"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_unit_of_measure_deleted_at" ON "unit_of_measure" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "taxonomy_country" cascade;`);

    this.addSql(`drop table if exists "taxonomy_currency" cascade;`);

    this.addSql(`drop table if exists "unit_of_measure" cascade;`);
  }

}
