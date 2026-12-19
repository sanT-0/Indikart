import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217130000 extends Migration {

  override async up(): Promise<void> {
    // Private inline copy for KYC documents when no object storage is configured.
    this.addSql(`alter table "vendor_kyc_document" add column if not exists "content_base64" text null;`);
    // Retire any public/external KYC links from the old metadata-only upload flow.
    this.addSql(`update "vendor_kyc_document" set "file_url" = 'private://vendor-kyc-document/' || "id" where "file_url" like '/static/%' or "file_url" like 'http://%' or "file_url" like 'https://%';`);
    this.addSql(`update "vendor_kyc" set "document_url" = 'private://vendor-kyc/' || "id" where "document_url" like '/static/%' or "document_url" like 'http://%' or "document_url" like 'https://%';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "vendor_kyc_document" drop column if exists "content_base64";`);
  }

}
