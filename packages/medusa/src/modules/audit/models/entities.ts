import { model } from "@medusajs/utils"

// Append-only trail of operator actions. Never update or delete rows from app code.
export const AdminAuditLog = model.define("admin_audit_log", {
  id: model.id({ prefix: "audit" }).primaryKey(),
  actor_type: model.text().default("user"),
  actor_id: model.text(),
  actor_email: model.text(),
  role: model.text(),
  action: model.text(),
  entity: model.text(),
  entity_id: model.text().nullable(),
  details: model.json().nullable(),
})
