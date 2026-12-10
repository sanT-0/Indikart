import { MedusaService } from "@medusajs/modules-sdk"
import {
  VendorPayout,
  PayoutLedger,
  TDSRecord,
  Reconciliation,
} from "./models"

class PayoutService extends MedusaService({
  VendorPayout,
  PayoutLedger,
  TDSRecord,
  Reconciliation,
}) {}

export default PayoutService
