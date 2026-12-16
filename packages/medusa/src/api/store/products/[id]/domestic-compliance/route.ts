import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const extensionService = req.scope.resolve("product_extension") as any
  const [compliance] = await extensionService.listProductDomesticCompliances(
    { product_id: req.params.id },
    { take: 1 }
  )
  res.json({ domestic_compliance: compliance ?? null })
}
