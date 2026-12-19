import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218090000 extends Migration {

  override async up(): Promise<void> {
    // Webhook idempotency is scoped per provider; event ids are not globally unique.
    this.addSql(`drop index if exists "IDX_payment_webhook_event_event_id_unique";`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_payment_webhook_event_provider_event_id_unique" ON "payment_webhook_event" ("provider", "event_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_refund_provider_refund_ref" ON "order_refund" ("provider_refund_ref") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_order_refund_provider_refund_ref";`);
    this.addSql(`drop index if exists "IDX_payment_webhook_event_provider_event_id_unique";`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_payment_webhook_event_event_id_unique" ON "payment_webhook_event" ("event_id") WHERE deleted_at IS NULL;`);
  }

}
