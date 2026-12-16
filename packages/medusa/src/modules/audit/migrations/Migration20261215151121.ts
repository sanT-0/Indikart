import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215151121 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "admin_audit_log" add column if not exists "actor_type" text not null default 'user';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "admin_audit_log" drop column if exists "actor_type";`);
  }

}
