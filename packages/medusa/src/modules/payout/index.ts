import { Module } from "@medusajs/modules-sdk"
import PayoutService from "./service"

export const PAYOUT_MODULE = "payout"

@Module(PAYOUT_MODULE, {
  service: PayoutService,
})
class PayoutModule {}

export default PayoutModule
