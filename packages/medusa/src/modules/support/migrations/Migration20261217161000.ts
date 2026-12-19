import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261217161000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "support_ticket" ("id" text not null, "number" text not null, "subject" text not null, "status" text not null default 'open', "requester_type" text not null, "requester_id" text not null, "requester_email" text not null, "order_id" text null, "assigned_to" text null, "last_message_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "support_ticket_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_support_ticket_number_unique" ON "support_ticket" ("number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_status" ON "support_ticket" ("status") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_requester" ON "support_ticket" ("requester_type", "requester_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "support_ticket_message" ("id" text not null, "ticket_id" text not null, "sender_type" text not null, "sender_id" text null, "sender_email" text not null, "body" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "support_ticket_message_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_support_ticket_message_ticket_id" ON "support_ticket_message" ("ticket_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "support_ticket_message" cascade;`);
    this.addSql(`drop table if exists "support_ticket" cascade;`);
  }

}
