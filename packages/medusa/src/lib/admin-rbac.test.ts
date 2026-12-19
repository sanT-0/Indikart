// Role isolation helpers for admin routes (Phase 8 acceptance).
import assert from "node:assert/strict"
import test from "node:test"
import { createRequire } from "node:module"
import { Modules } from "@medusajs/framework/utils"

// These modules use extensionless workspace imports; ts-node resolves them.
const requireCjs = createRequire(`${process.cwd()}/src/lib/admin-rbac.test.ts`)
requireCjs("ts-node").register({
  transpileOnly: true,
  compilerOptions: { module: "CommonJS", moduleResolution: "node", esModuleInterop: true },
})
const { ADMIN_ROLES, getAdminActor, isAdminRole, requireAdminRole, roleOf } = requireCjs("./admin.ts")
const { adminRoleGuard } = requireCjs("./admin-guard.ts")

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

function requestWith(role: string | null | undefined) {
  return {
    scope: {
      resolve(key: string) {
        if (key === Modules.USER || key === "user") {
          return {
            retrieveUser: async () => ({
              id: "usr_1",
              email: "operator@indikart.test",
              metadata: role == null ? {} : { role },
            }),
          }
        }
        throw new Error(`Unexpected service ${key}`)
      },
    },
    auth_context: { actor_id: "usr_1" },
  } as any
}

test("known roles are kept and unknown or missing roles fall back to support", () => {
  assert.deepEqual([...ADMIN_ROLES], ["admin", "ops", "finance", "support"])
  assert.equal(isAdminRole("ops"), true)
  assert.equal(isAdminRole("owner"), false)
  assert.equal(roleOf({ metadata: { role: "finance" } }), "finance")
  assert.equal(roleOf({ metadata: { role: "superuser" } }), "support")
  assert.equal(roleOf({ metadata: null }), "support")
  assert.equal(roleOf({}), "support")
})

test("requireAdminRole answers 401 without an actor and 403 for the wrong role", async () => {
  const anonRes = makeRes()
  const anon = await requireAdminRole(
    { scope: requestWith("admin").scope, auth_context: {} } as any,
    anonRes as any,
    ["admin"]
  )
  assert.equal(anon, null)
  assert.equal(anonRes.statusCode, 401)

  const wrongRes = makeRes()
  const wrong = await requireAdminRole(requestWith("support"), wrongRes as any, ["admin"])
  assert.equal(wrong, null)
  assert.equal(wrongRes.statusCode, 403)

  const okRes = makeRes()
  const ok = await requireAdminRole(requestWith("ops"), okRes as any, ["admin", "ops"])
  assert.equal(ok?.role, "ops")
  assert.equal(okRes.statusCode, 200)
})

test("adminRoleGuard separates read access from write access per role", async () => {
  let called = 0
  const guard = adminRoleGuard(["admin", "ops", "support"], ["admin", "ops"])
  const res = makeRes()

  await guard({ method: "GET", ...requestWith("support") } as any, res as any, async () => {
    called++
  })
  assert.equal(called, 1)
  assert.equal(res.statusCode, 200)

  await guard({ method: "POST", ...requestWith("support") } as any, res as any, async () => {
    called++
  })
  assert.equal(called, 1, "support may read but not write")
  assert.equal(res.statusCode, 403)

  await guard({ method: "POST", ...requestWith("finance") } as any, res as any, async () => {
    called++
  })
  assert.equal(called, 1)
  assert.equal(res.statusCode, 403)

  await guard({ method: "POST", ...requestWith("ops") } as any, res as any, async () => {
    called++
  })
  assert.equal(called, 2)

  const anonRes = makeRes()
  await guard(
    { method: "GET", scope: requestWith("admin").scope, auth_context: {} } as any,
    anonRes as any,
    async () => {
      called++
    }
  )
  assert.equal(called, 2)
  assert.equal(anonRes.statusCode, 401)
})

test("an operator with an unrecognised role cannot reach admin-only routes", async () => {
  const res = makeRes()
  const actor = await getAdminActor(requestWith("superuser"))
  assert.equal(actor?.role, "support")
  const allowed = await requireAdminRole(requestWith("superuser"), res as any, ["admin"])
  assert.equal(allowed, null)
  assert.equal(res.statusCode, 403)
})
