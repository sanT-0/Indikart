// File provider selection: Cloudflare R2 (S3-compatible) once the owner sets
// the R2 env vars, the local provider otherwise. Pure so it can be unit-tested
// and reused by the admin integration-status endpoint.
export type FileProviderDefinition = {
  resolve: string
  id: string
  options: Record<string, unknown>
}

export type FileStorageStatus = {
  provider: "s3" | "local"
  configured: boolean
  missing: string[]
  public_url: string | null
}

export const FILE_STORAGE_REQUIRED_ENV = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
] as const

type Env = Record<string, string | undefined>

const value = (env: Env, key: string) => String(env[key] ?? "").trim()

export function getFileStorageStatus(env: Env = process.env): FileStorageStatus {
  const missing = FILE_STORAGE_REQUIRED_ENV.filter((key) => !value(env, key))
  if (missing.length) {
    return { provider: "local", configured: false, missing: [...missing], public_url: null }
  }
  const account = value(env, "R2_ACCOUNT_ID")
  const bucket = value(env, "R2_BUCKET")
  const publicUrl =
    value(env, "R2_PUBLIC_URL") || `https://${bucket}.${account}.r2.cloudflarestorage.com`
  return { provider: "s3", configured: true, missing: [], public_url: publicUrl }
}

export function resolveFileProvider(env: Env = process.env): FileProviderDefinition {
  const status = getFileStorageStatus(env)
  if (status.provider === "local") {
    // Local provider serves files from <project>/static (dev only, not durable
    // across deploys).
    return { resolve: "@medusajs/medusa/file-local", id: "local", options: {} }
  }
  return {
    resolve: "@medusajs/file-s3",
    id: "s3",
    options: {
      access_key_id: value(env, "R2_ACCESS_KEY_ID"),
      secret_access_key: value(env, "R2_SECRET_ACCESS_KEY"),
      region: "auto",
      bucket: value(env, "R2_BUCKET"),
      endpoint: `https://${value(env, "R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
      file_url: status.public_url,
      prefix: value(env, "R2_PREFIX"),
      // R2 has no object ACLs — public reads come from the bucket policy.
      acl: false,
      cache_control: "public, max-age=31536000",
    },
  }
}
