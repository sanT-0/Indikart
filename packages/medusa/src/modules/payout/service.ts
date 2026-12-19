import { MedusaService } from "@medusajs/utils"
import { VendorPayout, PayoutLedger, TDSRecord, Reconciliation, SettlementAdjustment } from "./models"

class PayoutService extends MedusaService({
  VendorPayout,
  PayoutLedger,
  TDSRecord,
  Reconciliation,
  SettlementAdjustment,
}) {}

export default PayoutService
