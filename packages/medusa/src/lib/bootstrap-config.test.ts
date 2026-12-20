import test from "node:test"
import assert from "node:assert/strict"
import { parseBootstrapEnv } from "./bootstrap-config.ts"

test("missing email and password reports both variables without echoing values", () => {
  const res = parseBootstrapEnv({ BOOTSTRAP_ADMIN_PASSWORD: "short" })
  assert.ok("error" in res)
  assert.match(res.error, /BOOTSTRAP_ADMIN_EMAIL is required/)
  assert.match(res.error, /BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters/)
  assert.doesNotMatch(res.error, /short/)
})

test("invalid email and unknown role are rejected", () => {
  const res = parseBootstrapEnv({
    BOOTSTRAP_ADMIN_EMAIL: "not-an-email",
    BOOTSTRAP_ADMIN_PASSWORD: "supersecret",
    BOOTSTRAP_ADMIN_ROLE: "owner",
  })
  assert.ok("error" in res)
  assert.match(res.error, /BOOTSTRAP_ADMIN_EMAIL is not a valid email/)
  assert.match(res.error, /BOOTSTRAP_ADMIN_ROLE must be one of: admin, ops, finance, support/)
})

test("valid env normalizes the email and defaults the role to admin", () => {
  const res = parseBootstrapEnv({
    BOOTSTRAP_ADMIN_EMAIL: "  Owner@Indikartz.com ",
    BOOTSTRAP_ADMIN_PASSWORD: "a-strong-password",
  })
  assert.ok("config" in res)
  assert.deepEqual(res.config, {
    adminEmail: "owner@indikartz.com",
    adminPassword: "a-strong-password",
    adminRole: "admin",
  })
})

test("explicit role is kept", () => {
  const res = parseBootstrapEnv({
    BOOTSTRAP_ADMIN_EMAIL: "ops@indikartz.com",
    BOOTSTRAP_ADMIN_PASSWORD: "a-strong-password",
    BOOTSTRAP_ADMIN_ROLE: "ops",
  })
  assert.ok("config" in res)
  assert.equal(res.config.adminRole, "ops")
})
