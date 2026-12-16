import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Everything the supplier portal renders, scoped to the signed-in supplier.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const supplierId = (req as any).auth_context?.actor_id
  if (!supplierId) {
    res.status(401).json({ message: "Not authenticated as a supplier." })
    return
  }

  const supplierService = req.scope.resolve("supplier") as any
  try {
    const supplier = await supplierService.retrieveSupplier(supplierId)
    const [account] = await supplierService.listSupplierAccounts({ supplier_id: supplierId })
    res.json({
      supplier: {
        id: supplier.id,
        company_name: supplier.company_name,
        contact_name: supplier.contact_name,
        email: supplier.email,
        phone: supplier.phone,
        pan: supplier.pan,
        gstin: supplier.gstin,
        address: supplier.address,
        city: supplier.city,
        state: supplier.state,
        country_code: supplier.country_code,
        postal_code: supplier.postal_code,
        status: supplier.status,
        login_email: account?.email ?? null,
        created_at: supplier.created_at,
      },
    })
  } catch {
    res.status(404).json({ message: "Supplier profile not found." })
  }
}
