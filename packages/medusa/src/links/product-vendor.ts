import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import VendorModule from "../modules/vendor"

// A vendor has many products; a product belongs to one vendor.
export default defineLink(
  { linkable: ProductModule.linkable.product, isList: true },
  VendorModule.linkable.vendor
)
