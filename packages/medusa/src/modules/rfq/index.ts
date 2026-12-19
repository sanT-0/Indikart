import { Module } from "@medusajs/framework/utils"
import RfqService from "./service"

export default Module("rfq", {
  service: RfqService,
})
