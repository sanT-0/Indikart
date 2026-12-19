import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218090100 extends Migration {

  override async up(): Promise<void> {
    // Notification centre filters by recipient type + id or email.
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_notification_outbox_recipient_id" ON "notification_outbox" ("recipient_type", "recipient_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_notification_outbox_recipient_email" ON "notification_outbox" ("recipient_type", "recipient_email") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_notification_outbox_recipient_email";`);
    this.addSql(`drop index if exists "IDX_notification_outbox_recipient_id";`);
  }

}
