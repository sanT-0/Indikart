import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261216090100 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "country_shipping_rule" ("id" text not null, "country_code" text not null, "business_model" text null, "is_allowed" boolean not null default true, "shipping_fee" integer not null default 0, "handling_fee" integer not null default 0, "duty_pct" double precision not null default 0, "tax_pct" double precision not null default 0, "min_days" integer null, "max_days" integer null, "blocked_reason" text null, "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "country_shipping_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_country_shipping_rule_country_code" ON "country_shipping_rule" ("country_code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_country_shipping_rule_deleted_at" ON "country_shipping_rule" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "country_shipping_rule" cascade;`);
  }

}
