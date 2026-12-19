import assert from "node:assert/strict"
import test from "node:test"
import { createRequire } from "node:module"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

const requireCjs = createRequire(`${process.cwd()}/src/lib/reconciliation-route.test.ts`)
requireCjs("ts-node").register({
  transpileOnly: true,
  compilerOptions: { module: "CommonJS", moduleResolution: "node", esModuleInterop: true },
})
const { GET: reconciliationGET } = requireCjs("../api/admin/reconciliation/route.ts")

function makeRes() {
  return {
    statusCode: 200,
    body: undefined as any,
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(body: any) {
      this.body = body
      return this
    },
  }
}

function makeScope(role: string) {
  return {
    resolve(key: string) {
      if (key === Modules.USER || key === "user") {
        return {
          retrieveUser: async () => ({
            id: "usr_1",
            email: `${role}@indikart.test`,
            metadata: { role },
          }),
        }
      }
      if (key === ContainerRegistrationKeys.QUERY) {
        return {
          graph: async () => ({
            data: [{ id: "o1", display_id: 101, total: 100000, currency_code: "inr" }],
          }),
        }
      }
      if (key === "order_extension") {
        return {
          listPaymentRecords: async () => [
            { id: "pr1", order_id: "o1", provider: "stripe", amount: 100000, status: "captured" },
          ],
          listOrderRefunds: async () => [],
          listPaymentWebhookEvents: async () => [],
        }
      }
      if (key === "payout") {
        return {
          listVendorPayouts: async () => [],
          listPayoutLedgers: async () => [],
          listSettlementAdjustments: async () => [],
        }
      }
      if (key === "vendor") return { listVendors: async () => [] }
      throw new Error(`Unexpected service ${key}`)
    },
  }
}

test("reconciliation endpoint is limited to admin and finance", async () => {
  const supportRes = makeRes()
  await reconciliationGET(
    { scope: makeScope("support"), auth_context: { actor_id: "usr_1" } } as any,
    supportRes as any
  )
  assert.equal(supportRes.statusCode, 403)

  const anonRes = makeRes()
  await reconciliationGET({ scope: makeScope("finance"), auth_context: {} } as any, anonRes as any)
  assert.equal(anonRes.statusCode, 401)
})

test("reconciliation endpoint returns the built report for finance", async () => {
  const res = makeRes()
  await reconciliationGET(
    { scope: makeScope("finance"), auth_context: { actor_id: "usr_1" } } as any,
    res as any
  )
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.ok, true)
  assert.equal(res.body.summary.orders, 1)
  assert.equal(res.body.summary.captured_amount, 100000)
  assert.ok(typeof res.body.generated_at === "string")
})
