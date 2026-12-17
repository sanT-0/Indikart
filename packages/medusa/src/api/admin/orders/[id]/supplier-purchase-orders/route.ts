import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../../../lib/admin"
import { cleanText, normalizeCode } from "../../../../../lib/account-rules"
import {
  bigFields,
  ensureOrderBusinessModel,
  nextSupplierPoNumber,
  queueOrderNotification,
  raw,
  writeModelAudit,
  writeOrderStatus,
} from "../../../../../lib/business-models"

const intAmount = (value: unknown): number | null => {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n)
}

async function resolveSupplier(req: MedusaRequest, actor: { id: string }, body: Record<string, unknown>) {
  const supplierService = req.scope.resolve("supplier") as any
  const vendorService = req.scope.resolve("vendor") as any
  const authService = req.scope.resolve(Modules.AUTH) as any

  const supplierId = cleanText(body.supplier_id, 80)
  if (supplierId) {
    const supplier = await supplierService.retrieveSupplier(supplierId).catch(() => null)
    if (!supplier) return { error: "Supplier not found." as string }
    return { supplier }
  }

  const vendorId = cleanText(body.vendor_id, 80)
  if (vendorId) {
    const vendor = await vendorService.retrieveVendor(vendorId).catch(() => null)
    if (!vendor) return { error: "Vendor not found." as string }
    const [linked] = await supplierService.listSuppliers({ linked_vendor_id: vendorId })
    if (linked) return { supplier: linked }

    const loginEmail = vendor.metadata?.login_email ?? null
    const email = loginEmail && String(loginEmail).includes("@")
      ? String(loginEmail).toLowerCase()
      : `${vendor.id}@vendor.indikartz.local`
    const [existingByEmail] = await supplierService.listSuppliers({ email })
    if (existingByEmail) {
      const supplier = await supplierService.updateSuppliers({ id: existingByEmail.id, linked_vendor_id: vendorId })
      return { supplier }
    }
    const address = vendor.address ?? {}
    const supplier = await supplierService.createSuppliers({
      company_name: vendor.company_name,
      contact_name: null,
      email,
      phone: null,
      pan: vendor.pan,
      gstin: vendor.gstin,
      address: [address.line1, address.line2].filter(Boolean).join(", ") || null,
      city: address.city ?? null,
      state: address.state ?? null,
      postal_code: address.postal_code ?? null,
      country_code: String(address.country ?? "IN").toUpperCase().slice(0, 2) || "IN",
      status: "active",
      linked_vendor_id: vendorId,
      created_by: actor.id,
    })
    // Best effort: let the existing vendor login also act as this supplier.
    try {
      const identities = await authService.listProviderIdentities({ entity_id: email })
      const authIdentityId = identities?.[0]?.auth_identity_id ?? identities?.[0]?.authIdentityId
      if (authIdentityId) {
        const [account] = await supplierService.listSupplierAccounts({ auth_identity_id: authIdentityId })
        if (!account) {
          await supplierService.createSupplierAccounts({ supplier_id: supplier.id, auth_identity_id: authIdentityId, email })
        }
        const identity = await authService.retrieveAuthIdentity(authIdentityId).catch(() => null)
        if (identity) {
          await authService.updateAuthIdentities({
            id: authIdentityId,
            app_metadata: { ...(identity.app_metadata ?? {}), supplier_id: supplier.id },
          })
        }
      }
    } catch {
      // PO creation still works; admin can create a dedicated supplier login later.
    }
    return { supplier }
  }

  // Inline external supplier.
  const companyName = cleanText(body.supplier_company_name, 200)
  const email = cleanText(body.supplier_email, 200)?.toLowerCase() ?? null
  if (!companyName || !email || !email.includes("@")) {
    return { error: "Choose a supplier/vendor or provide supplier_company_name and supplier_email." as string }
  }
  const [existingByEmail] = await supplierService.listSuppliers({ email })
  if (existingByEmail) return { supplier: existingByEmail }
  const supplier = await supplierService.createSuppliers({
    company_name: companyName,
    contact_name: cleanText(body.supplier_contact_name, 120),
    email,
    phone: cleanText(body.supplier_phone, 40),
    pan: cleanText(body.supplier_pan, 20),
    gstin: cleanText(body.supplier_gstin, 20),
    address: cleanText(body.supplier_address, 300),
    city: cleanText(body.supplier_city, 80),
    state: cleanText(body.supplier_state, 80),
    postal_code: cleanText(body.supplier_postal_code, 20),
    country_code: normalizeCode(body.supplier_country_code ?? "IN", 2) ?? "IN",
    status: "active",
    created_by: actor.id,
  })
  return { supplier }
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return

  const orderId = req.params.id
  const body = (req.body ?? {}) as Record<string, unknown>
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const supplierService = req.scope.resolve("supplier") as any

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "currency_code"],
    filters: { id: orderId },
  })
  const order = (orders as any[])[0]
  if (!order) {
    res.status(404).json({ message: "Order not found." })
    return
  }

  const modelRow = await ensureOrderBusinessModel(req.scope, orderId)
  if (!modelRow) {
    res.status(409).json({ message: "Order finance snapshot is not ready yet." })
    return
  }
  if (modelRow.model !== "merchant_exporter") {
    res.status(409).json({ message: "Supplier purchase orders are only for merchant-exporter orders." })
    return
  }

  const supplierResult: any = await resolveSupplier(req, actor, body)
  if (supplierResult.error) {
    res.status(400).json({ message: supplierResult.error })
    return
  }
  const supplier = supplierResult.supplier

  const rawItems = Array.isArray(body.items) ? (body.items as any[]) : []
  if (!rawItems.length) {
    res.status(400).json({ message: "At least one purchase order item is required." })
    return
  }
  const items: any[] = []
  for (const item of rawItems) {
    const description = cleanText(item.description, 300)
    const quantity = Number(item.quantity)
    const unitCost = intAmount(item.unit_cost)
    if (!description || !Number.isFinite(quantity) || quantity <= 0 || unitCost == null) {
      res.status(400).json({ message: "Each item needs a description, positive quantity and unit cost in minor units." })
      return
    }
    const lineTotal = Math.round(quantity * unitCost)
    items.push({
      product_id: cleanText(item.product_id, 80),
      variant_id: cleanText(item.variant_id, 80),
      description,
      quantity,
      unit_code: cleanText(item.unit_code, 20) ?? "piece",
      ...bigFields("unit_cost", unitCost),
      ...bigFields("line_total", lineTotal),
      received_qty: 0,
    })
  }

  const subtotal = items.reduce((sum, item) => sum + Math.round(item.line_total), 0)
  const shippingCost = intAmount(body.shipping_cost ?? 0) ?? 0
  const taxTotal = intAmount(body.tax_total ?? 0) ?? 0
  const total = subtotal + shippingCost + taxTotal
  const currency = normalizeCode(body.currency_code ?? order.currency_code ?? "INR", 3) ?? "INR"
  const send = body.send !== false
  const status = send ? "sent" : "draft"
  const expected = body.expected_delivery_date ? new Date(String(body.expected_delivery_date)) : null

  const number = await nextSupplierPoNumber(req.scope)
  const po = await supplierService.createSupplierPurchaseOrders({
    number,
    order_id: orderId,
    supplier_id: supplier.id,
    status,
    currency_code: currency.toLowerCase(),
    ...bigFields("subtotal", subtotal),
    ...bigFields("shipping_cost", shippingCost),
    ...bigFields("tax_total", taxTotal),
    ...bigFields("total", total),
    expected_delivery_date: expected && !Number.isNaN(expected.getTime()) ? expected : null,
    payment_terms: cleanText(body.payment_terms, 300),
    notes: cleanText(body.notes, 1000),
    created_by: actor.id,
    metadata: { order_display_id: order.display_id },
  })
  const createdItems = await supplierService.createSupplierPurchaseItems(
    items.map((item) => ({ ...item, purchase_order_id: po.id }))
  )

  if (send) {
    await queueOrderNotification(req.scope, {
      template: "supplier_po.sent",
      recipient_type: "supplier",
      recipient_id: supplier.id,
      recipient_email: supplier.email,
      subject: `New purchase order ${po.number} from Indikartz`,
      payload: { purchase_order_id: po.id, number: po.number, order_id: orderId, total },
      entity_type: "supplier_purchase_order",
      entity_id: po.id,
    })
  }
  await writeOrderStatus(req.scope, {
    order_id: orderId,
    scope: "order",
    status: "supplier_po_created",
    note: `${po.number} to ${supplier.company_name} (${status})`,
    changed_by: actor.email,
  })
  await writeModelAudit(req.scope, actor, {
    action: "supplier_po.create",
    order_id: orderId,
    details: { purchase_order_id: po.id, number: po.number, supplier_id: supplier.id, total, status },
  })

  res.status(201).json({
    purchase_order: {
      ...po,
      subtotal,
      shipping_cost: shippingCost,
      tax_total: taxTotal,
      total,
      supplier_name: supplier.company_name,
      items: createdItems,
    },
  })
}
