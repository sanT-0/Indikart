import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261212023351 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "vendor_application" add column if not exists "bank_account" jsonb null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "vendor_application" drop column if exists "bank_account";`);
  }

}
