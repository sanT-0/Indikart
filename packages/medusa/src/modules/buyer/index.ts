import { Module } from "@medusajs/framework/utils"
import BuyerService from "./service"

export default Module("buyer", {
  service: BuyerService,
})
