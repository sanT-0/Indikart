import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217150000 extends Migration {

  override async up(): Promise<void> {
    // Medusa bigNumber fields need the matching raw_<field> jsonb payload
    // (codebase convention: amount + raw_amount). Migration20261217140000
    // created payment_record without it; additive fix.
    this.addSql(`alter table "payment_record" add column if not exists "raw_amount" jsonb not null default '{"value": "0", "precision": 20}'::jsonb;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "payment_record" drop column if exists "raw_amount";`);
  }

}
