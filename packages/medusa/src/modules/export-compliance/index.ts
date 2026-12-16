import { Module } from "@medusajs/framework/utils"
import ExportComplianceService from "./service"

export default Module("export_compliance", {
  service: ExportComplianceService,
})
