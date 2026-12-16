import { Module } from "@medusajs/framework/utils"
import AuditService from "./service"

export default Module("admin_audit", {
  service: AuditService,
})
