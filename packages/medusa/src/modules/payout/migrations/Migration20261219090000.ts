import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261219090000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "settlement_adjustment" add column if not exists "applied_payout_id" text null;`);
    this.addSql(`create index if not exists "IDX_settlement_adjustment_applied_payout_id" on "settlement_adjustment" ("applied_payout_id") where deleted_at is null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_settlement_adjustment_applied_payout_id";`);
    this.addSql(`alter table if exists "settlement_adjustment" drop column if exists "applied_payout_id";`);
  }

}
