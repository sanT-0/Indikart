import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole, writeAudit } from "../../../lib/admin"
import { cleanText } from "../../../lib/account-rules"

const POLICY_RULES: Record<string, { type: "bool" | "int"; min?: number; max?: number }> = {
  tiers_enabled: { type: "bool" },
  tier_max_count: { type: "int", min: 0, max: 20 },
  min_tier_qty: { type: "int", min: 1, max: 100000 },
  max_discount_pct: { type: "int", min: 0, max: 90 },
  negotiated_pricing_enabled: { type: "bool" },
  business_discount_requires_verification: { type: "bool" },
}

function parsePolicyValue(key: string, value: unknown): any {
  const spec = POLICY_RULES[key]
  if (!spec) throw new RangeError(`Unknown policy key: ${key}`)
  if (spec.type === "bool") {
    if (value === true || value === "true" || value === "on" || value === "1") return true
    if (value === false || value === "false" || value === "off" || value === "0") return false
    throw new RangeError(`${key} must be true or false.`)
  }
  const n = Number(value)
  if (!Number.isInteger(n) || n < (spec.min ?? 0) || n > (spec.max ?? 100000)) {
    throw new RangeError(`${key} is out of range.`)
  }
  return n
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops", "finance", "support"])
  if (!actor) return
  const pricing = req.scope.resolve("pricing_extension") as any
  const vendorService = req.scope.resolve("vendor") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const [rules, policies, vendorPolicies, vendors] = await Promise.all([
    pricing.listProductPriceRules({}, { order: { created_at: "DESC" } }),
    pricing.listPricingPolicies({}),
    pricing.listVendorPricingPolicies({}),
    vendorService.listVendors({}, { order: { company_name: "ASC" } }),
  ])

  const productIds = Array.from(new Set((rules as any[]).map((r) => r.product_id)))
  const { data: products } = productIds.length
    ? await query.graph({
        entity: "product",
        fields: [
          "id",
          "title",
          "handle",
          "status",
          "variants.prices.amount",
          "variants.prices.currency_code",
        ],
        filters: { id: { $in: productIds } },
      })
    : { data: [] as any[] }
  const productMap = new Map<string, any>((products as any[]).map((p) => [p.id, p]))

  res.json({
    rules: (rules as any[]).map((r) => {
      const product = productMap.get(r.product_id)
      const prices = (product?.variants?.[0]?.prices ?? []).map((price: any) => ({
        currency: price.currency_code,
        amount:
          typeof price.amount === "number" ? price.amount : Number(price.raw_amount?.value ?? 0),
      }))
      return {
        ...r,
        unit_price:
          typeof r.unit_price === "number" ? r.unit_price : Number(r.raw_unit_price?.value ?? r.unit_price),
        product_title: product?.title ?? "Deleted product",
        product_handle: product?.handle ?? null,
        base_prices: prices,
      }
    }),
    policy: Object.fromEntries((policies as any[]).map((p) => [p.key, p.value])),
    vendor_policies: vendorPolicies,
    vendors: (vendors as any[]).map((v) => ({ id: v.id, company_name: v.company_name })),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await requireAdminRole(req, res, ["admin", "ops"])
  if (!actor) return
  const body = (req.body ?? {}) as Record<string, any>
  const intent = String(body.intent ?? "")
  const pricing = req.scope.resolve("pricing_extension") as any
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  try {
    if (intent === "review-rule") {
      const id = cleanText(body.rule_id, 64)
      const action = String(body.action ?? "")
      const reason = cleanText(body.reason, 500)
      if (!id || (action !== "approve" && action !== "reject")) {
        res.status(400).json({ message: "Rule and approve/reject action are required." })
        return
      }
      if (action === "reject" && !reason) {
        res.status(400).json({ message: "A rejection reason is required." })
        return
      }
      const rule = await pricing.retrieveProductPriceRule(id)
      if (!rule) {
        res.status(404).json({ message: "Price rule not found." })
        return
      }
      if (action === "approve") {
        const policies = await pricing.listPricingPolicies({})
        const policy = Object.fromEntries((policies as any[]).map((p) => [p.key, p.value]))
        if (policy.tiers_enabled === false) {
          res.status(400).json({ message: "Tier pricing is disabled in the pricing policy." })
          return
        }
        if (policy.min_tier_qty && Number(rule.min_qty) < Number(policy.min_tier_qty)) {
          res.status(400).json({ message: `Minimum tier quantity is ${policy.min_tier_qty}.` })
          return
        }

        const vendorPolicy = rule.vendor_id
          ? (await pricing.listVendorPricingPolicies({ vendor_id: rule.vendor_id }))[0]
          : null
        if (vendorPolicy && vendorPolicy.can_offer_tiers === false) {
          res.status(400).json({ message: "This vendor is not allowed to offer tier pricing." })
          return
        }
        const maxDiscount = Number(
          vendorPolicy?.max_discount_pct ?? policy.max_discount_pct ?? 100
        )
        const { data: products } = await query.graph({
          entity: "product",
          fields: ["id", "variants.prices.amount", "variants.prices.currency_code"],
          filters: { id: rule.product_id },
        })
        const product = (products as any[])[0]
        const prices = product?.variants?.[0]?.prices ?? []
        const base = prices.find((p: any) => p.currency_code === rule.currency_code)
        if (base) {
          const baseAmount = Number(base.amount)
          const rulePrice = Number(rule.unit_price)
          if (baseAmount > 0) {
            const discount = ((baseAmount - rulePrice) / baseAmount) * 100
            if (discount > maxDiscount) {
              res.status(400).json({
                message: `Discount ${discount.toFixed(1)}% exceeds the ${maxDiscount}% cap.`,
              })
              return
            }
          }
        }
        await pricing.updateProductPriceRules({
          id: rule.id,
          status: "approved",
          rejection_reason: null,
          reviewed_by: actor.email,
          reviewed_at: new Date(),
        })
      } else {
        await pricing.updateProductPriceRules({
          id: rule.id,
          status: "rejected",
          rejection_reason: reason,
          reviewed_by: actor.email,
          reviewed_at: new Date(),
        })
      }
      await writeAudit(req, actor, {
        action: `pricing.rule.${action}`,
        entity: "product_price_rule",
        entity_id: rule.id,
        details: {
          before: {
            status: rule.status,
            unit_price: Number(rule.unit_price),
            min_qty: rule.min_qty,
            max_qty: rule.max_qty,
            currency_code: rule.currency_code,
          },
          after: {
            status: action === "approve" ? "approved" : "rejected",
            unit_price: Number(rule.unit_price),
            min_qty: rule.min_qty,
            max_qty: rule.max_qty,
            currency_code: rule.currency_code,
            reason: reason ?? null,
          },
        },
      })
      res.json({ ok: true })
      return
    }

    if (intent === "set-policy") {
      const policies = body.policies as Record<string, unknown>
      if (!policies || typeof policies !== "object") {
        res.status(400).json({ message: "Policies are required." })
        return
      }
      const updates: Record<string, any> = {}
      for (const [key, value] of Object.entries(policies)) {
        updates[key] = parsePolicyValue(key, value)
      }
      const existing = await pricing.listPricingPolicies({})
      const before = Object.fromEntries((existing as any[]).map((p) => [p.key, p.value]))
      for (const [key, value] of Object.entries(updates)) {
        const row = (existing as any[]).find((p) => p.key === key)
        if (row) await pricing.updatePricingPolicies({ key, value, updated_by: actor.email })
        else await pricing.createPricingPolicies({ key, value, updated_by: actor.email })
      }
      await writeAudit(req, actor, {
        action: "pricing.policy.update",
        entity: "pricing_policy",
        entity_id: "global",
        details: { before, after: { ...before, ...updates } },
      })
      res.json({ ok: true, policy: { ...before, ...updates } })
      return
    }

    if (intent === "set-vendor-policy") {
      const vendorId = cleanText(body.vendor_id, 64)
      if (!vendorId) {
        res.status(400).json({ message: "Vendor is required." })
        return
      }
      const vendors = req.scope.resolve("vendor") as any
      await vendors.retrieveVendor(vendorId)
      const existing = (await pricing.listVendorPricingPolicies({ vendor_id: vendorId }))[0]
      const pct =
        body.max_discount_pct === "" || body.max_discount_pct === null || body.max_discount_pct === undefined
          ? null
          : Number(body.max_discount_pct)
      if (pct !== null && (!Number.isInteger(pct) || pct < 0 || pct > 90)) {
        res.status(400).json({ message: "Max discount must be 0-90% or blank." })
        return
      }
      const tierMax =
        body.tier_max_count === "" || body.tier_max_count === null || body.tier_max_count === undefined
          ? null
          : Number(body.tier_max_count)
      if (tierMax !== null && (!Number.isInteger(tierMax) || tierMax < 0 || tierMax > 20)) {
        res.status(400).json({ message: "Tier max count must be 0-20 or blank." })
        return
      }
      const flag = (value: unknown, fallback: boolean) =>
        value === undefined ? fallback : value === true || value === "true" || value === "on" || value === "1"
      const payload = {
        vendor_id: vendorId,
        max_discount_pct: pct,
        tier_max_count: tierMax,
        can_offer_tiers: flag(body.can_offer_tiers, existing?.can_offer_tiers ?? true),
        can_offer_rfq: flag(body.can_offer_rfq, existing?.can_offer_rfq ?? true),
        can_negotiate: flag(body.can_negotiate, existing?.can_negotiate ?? true),
        updated_by: actor.email,
      }
      const saved = existing
        ? await pricing.updateVendorPricingPolicies({ id: existing.id, ...payload })
        : await pricing.createVendorPricingPolicies(payload)
      await writeAudit(req, actor, {
        action: "pricing.vendor_policy.update",
        entity: "vendor_pricing_policy",
        entity_id: vendorId,
        details: { before: existing ?? null, after: payload },
      })
      res.json({ ok: true, item: saved })
      return
    }

    res.status(400).json({ message: "Unknown pricing action." })
  } catch (error: any) {
    res.status(400).json({ message: error?.message ?? "Could not save." })
  }
}
