import { Module } from "@medusajs/framework/utils"
import SupportService from "./service"

export default Module("support", {
  service: SupportService,
})
