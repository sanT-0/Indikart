import { Module } from "@medusajs/framework/utils"
import PayoutService from "./service"

export default Module("payout", {
  service: PayoutService,
})
