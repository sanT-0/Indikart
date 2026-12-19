import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217130100 extends Migration {

  override async up(): Promise<void> {
    // Private inline copy for product compliance documents.
    this.addSql(`alter table "product_document" add column if not exists "content_base64" text null;`);
    // Admin verification of destination eligibility. Existing rows are grandfathered as verified.
    this.addSql(`alter table "product_country_availability" add column if not exists "verification_status" text not null default 'pending' check ("verification_status" in ('pending', 'verified', 'rejected'));`);
    this.addSql(`alter table "product_country_availability" add column if not exists "verified_by" text null;`);
    this.addSql(`alter table "product_country_availability" add column if not exists "verified_at" timestamptz null;`);
    this.addSql(`update "product_country_availability" set "verification_status" = 'verified' where "verification_status" = 'pending';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "product_country_availability" drop column if exists "verified_at";`);
    this.addSql(`alter table "product_country_availability" drop column if exists "verified_by";`);
    this.addSql(`alter table "product_country_availability" drop column if exists "verification_status";`);
    this.addSql(`alter table "product_document" drop column if exists "content_base64";`);
  }

}
