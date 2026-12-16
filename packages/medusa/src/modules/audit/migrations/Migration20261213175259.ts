import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213175259 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "admin_audit_log" ("id" text not null, "actor_id" text not null, "actor_email" text not null, "role" text not null, "action" text not null, "entity" text not null, "entity_id" text null, "details" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "admin_audit_log_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_admin_audit_log_deleted_at" ON "admin_audit_log" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "admin_audit_log" cascade;`);
  }

}
