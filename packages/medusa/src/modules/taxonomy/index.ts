import { Module } from "@medusajs/framework/utils"
import TaxonomyService from "./service"

export default Module("taxonomy", {
  service: TaxonomyService,
})
