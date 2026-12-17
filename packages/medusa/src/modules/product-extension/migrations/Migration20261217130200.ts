import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217130200 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "product_export_compliance" add column if not exists "verified_by" text null;`);
    this.addSql(`alter table "product_export_compliance" add column if not exists "verified_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "product_export_compliance" drop column if exists "verified_at";`);
    this.addSql(`alter table "product_export_compliance" drop column if exists "verified_by";`);
  }

}
