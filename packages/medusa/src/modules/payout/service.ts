import { MedusaService } from "@medusajs/utils"
import { VendorPayout, PayoutLedger, TDSRecord, Reconciliation } from "./models"

class PayoutService extends MedusaService({
  VendorPayout,
  PayoutLedger,
  TDSRecord,
  Reconciliation,
}) {}

export default PayoutService
