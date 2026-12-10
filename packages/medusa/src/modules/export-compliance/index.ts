import { Module } from "@medusajs/modules-sdk"
import ExportComplianceService from "./service"

export const EXPORT_COMPLIANCE_MODULE = "export-compliance"

@Module(EXPORT_COMPLIANCE_MODULE, {
  service: ExportComplianceService,
})
class ExportComplianceModule {}

export default ExportComplianceModule
