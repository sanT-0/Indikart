import { Module } from "@medusajs/modules-sdk"
import ProductExtensionService from "./service"

export const PRODUCT_EXTENSION_MODULE = "product-extension"

@Module(PRODUCT_EXTENSION_MODULE, {
  service: ProductExtensionService,
})
class ProductExtensionModule {}

export default ProductExtensionModule
