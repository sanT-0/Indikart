import test from "node:test"
import assert from "node:assert/strict"
import { getFileStorageStatus, resolveFileProvider } from "./file-storage.ts"

const completeEnv = {
  R2_ACCOUNT_ID: "acct123",
  R2_ACCESS_KEY_ID: "key-id",
  R2_SECRET_ACCESS_KEY: "secret-key",
  R2_BUCKET: "indikart-assets",
}

test("uses the local provider when R2 is not configured", () => {
  const status = getFileStorageStatus({})
  assert.equal(status.provider, "local")
  assert.equal(status.configured, false)
  assert.equal(status.missing.length, 4)

  const provider = resolveFileProvider({})
  assert.equal(provider.resolve, "@medusajs/medusa/file-local")
  assert.deepEqual(provider.options, {})
})

test("half-configured R2 falls back to local and names the missing variables", () => {
  const status = getFileStorageStatus({ R2_ACCOUNT_ID: "acct123", R2_BUCKET: "assets" })
  assert.equal(status.provider, "local")
  assert.deepEqual(status.missing, ["R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"])
  assert.equal(resolveFileProvider({ R2_ACCOUNT_ID: "acct123" }).resolve, "@medusajs/medusa/file-local")
})

test("uses the R2 S3 provider once every variable is set", () => {
  const status = getFileStorageStatus(completeEnv)
  assert.equal(status.provider, "s3")
  assert.equal(status.configured, true)
  assert.deepEqual(status.missing, [])

  const provider = resolveFileProvider(completeEnv)
  assert.equal(provider.resolve, "@medusajs/file-s3")
  assert.equal(provider.options.bucket, "indikart-assets")
  assert.equal(provider.options.region, "auto")
  assert.equal(provider.options.endpoint, "https://acct123.r2.cloudflarestorage.com")
  assert.equal(provider.options.file_url, "https://indikart-assets.acct123.r2.cloudflarestorage.com")
  assert.equal(provider.options.acl, false)
})

test("R2_PUBLIC_URL overrides the derived public base url", () => {
  const provider = resolveFileProvider({ ...completeEnv, R2_PUBLIC_URL: "https://cdn.example.com" })
  assert.equal(provider.options.file_url, "https://cdn.example.com")
})

test("the status never exposes access keys", () => {
  const status = getFileStorageStatus({ ...completeEnv, R2_ACCESS_KEY_ID: "key-id" })
  assert.ok(!JSON.stringify(status).includes("key-id"))
  assert.ok(!JSON.stringify(status).includes("secret-key"))
})
