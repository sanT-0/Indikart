import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../lib/admin"
import { hashPassword } from "../../../lib/password"
import { cleanText as clean } from "../../../lib/account-rules"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops", "support"]))) return

  const supplierService = req.scope.resolve("supplier") as any
  const [suppliers, accounts] = await Promise.all([
    supplierService.listSuppliers({}, { take: 500 }),
    supplierService.listSupplierAccounts({}, { take: 500 }),
  ])
  const accountBy = new Map<string, any>((accounts as any[]).map((a) => [a.supplier_id, a]))

  res.json({
    suppliers: (suppliers as any[]).map((s) => ({
      ...s,
      login_email: accountBy.get(s.id)?.email ?? null,
    })),
  })
}

// Creates a supplier record + emailpass login for apps/supplier.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const body = (req.body ?? {}) as Record<string, unknown>
  const companyName = clean(body.company_name)
  const email = clean(body.email, 200)?.toLowerCase() ?? null
  const password = typeof body.password === "string" ? body.password : ""
  if (!companyName || !email || !email.includes("@")) {
    res.status(400).json({ message: "Company name and a valid email are required." })
    return
  }
  if (password.length < 8) {
    res.status(400).json({ message: "Password must be at least 8 characters." })
    return
  }

  const supplierService = req.scope.resolve("supplier") as any
  const authService = req.scope.resolve(Modules.AUTH) as any

  const [emailTaken] = await supplierService.listSuppliers({ email })
  if (emailTaken) {
    res.status(409).json({ message: "A supplier with this email already exists." })
    return
  }
  const identityTaken = await authService.listProviderIdentities({ entity_id: email })
  if (identityTaken.length) {
    res.status(409).json({ message: "This email already has a login." })
    return
  }

  const supplier = await supplierService.createSuppliers({
    company_name: companyName,
    contact_name: clean(body.contact_name, 120),
    email,
    phone: clean(body.phone, 40),
    pan: clean(body.pan, 20),
    gstin: clean(body.gstin, 20),
    address: clean(body.address, 300),
    city: clean(body.city, 80),
    state: clean(body.state, 80),
    postal_code: clean(body.postal_code, 20),
    country_code: clean(body.country_code, 2)?.toUpperCase() ?? "IN",
    status: "active",
    created_by: actor.id,
  })

  try {
    const [identity] = await authService.createAuthIdentities([
      {
        app_metadata: { supplier_id: supplier.id },
        provider_identities: [
          {
            provider: "emailpass",
            entity_id: email,
            provider_metadata: { password: await hashPassword(password) },
          },
        ],
      },
    ])
    await supplierService.createSupplierAccounts({
      supplier_id: supplier.id,
      auth_identity_id: identity.id,
      email,
    })
  } catch {
    await supplierService.deleteSuppliers([supplier.id])
    res.status(500).json({ message: "Could not create the supplier login." })
    return
  }

  await writeAudit(req, actor, {
    action: "supplier.create",
    entity: "supplier",
    entity_id: supplier.id,
    details: { company_name: companyName, email },
  })

  res.status(201).json({ supplier })
}
